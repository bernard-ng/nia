import { createHash } from "node:crypto";

import { createServerOnlyFn } from "@tanstack/react-start";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";

import type { ContentLocale } from "~/core/api/contracts";
import { currentUser, findUser, toDateOnly } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import {
  activities,
  artifactVersions,
  artifacts,
  evidenceDocuments,
  evidenceFileVersions,
  evidenceRenditions,
  storedFiles,
} from "~/core/lib/db/schema";
import { getS3 } from "~/core/lib/storage/s3.server";

import type {
  DocumentRendition,
  DocumentSummary,
  documentIdSchema,
  updateDocumentSchema,
  uploadDocumentSchema,
} from "./document.contracts";

export async function readDocumentsForUser(userId: string): Promise<DocumentSummary[]> {
  const db = getDatabase();
  await findUser(db, userId);
  const evidence = await db
    .select({
      document: evidenceDocuments,
      file: storedFiles,
      rendition: evidenceRenditions,
      version: evidenceFileVersions,
    })
    .from(evidenceDocuments)
    .innerJoin(evidenceRenditions, eq(evidenceRenditions.documentId, evidenceDocuments.id))
    .innerJoin(evidenceFileVersions, eq(evidenceFileVersions.renditionId, evidenceRenditions.id))
    .innerJoin(storedFiles, eq(storedFiles.id, evidenceFileVersions.fileId))
    .where(eq(evidenceDocuments.userId, userId))
    .orderBy(desc(evidenceFileVersions.version));
  const artifactRows = await db
    .select({ artifact: artifacts, file: storedFiles, version: artifactVersions })
    .from(artifacts)
    .innerJoin(artifactVersions, eq(artifactVersions.artifactId, artifacts.id))
    .innerJoin(storedFiles, eq(storedFiles.id, artifactVersions.fileId))
    .where(eq(artifacts.userId, userId))
    .orderBy(desc(artifactVersions.version));

  const records = new Map<string, DocumentSummary>();
  for (const row of evidence) {
    if (records.has(row.rendition.id)) continue;
    records.set(row.rendition.id, {
      byteSize: row.file.byteSize,
      category: "Evidence",
      certified: row.rendition.certified,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
      id: row.rendition.id,
      language: row.rendition.locale.toUpperCase() as "EN" | "FR",
      name: row.document.name,
      rendition: row.rendition.kind === "original" ? "Original" : "Certified translation",
      updatedAt: toDateOnly(row.file.createdAt) ?? "",
      version: `v${row.version.version}`,
    });
  }
  for (const row of artifactRows) {
    if (records.has(row.artifact.id)) continue;
    records.set(row.artifact.id, {
      byteSize: row.file.byteSize,
      category: "Artifact",
      certified: false,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
      id: row.artifact.id,
      language: row.artifact.locale.toUpperCase() as "EN" | "FR",
      name: row.artifact.name,
      rendition: artifactRendition(row.artifact.type),
      updatedAt: toDateOnly(row.version.createdAt) ?? "",
      version: `v${row.version.version}`,
    });
  }
  return [...records.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const readDocuments = createServerOnlyFn(async (): Promise<DocumentSummary[]> => {
  const user = await currentUser(getDatabase());
  return readDocumentsForUser(user.id);
});

export const readDocumentFile = createServerOnlyFn(
  async (input: z.output<typeof documentIdSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
    const [row] =
      input.category === "Evidence"
        ? await db
            .select({ file: storedFiles })
            .from(evidenceFileVersions)
            .innerJoin(storedFiles, eq(storedFiles.id, evidenceFileVersions.fileId))
            .innerJoin(
              evidenceRenditions,
              eq(evidenceRenditions.id, evidenceFileVersions.renditionId),
            )
            .innerJoin(evidenceDocuments, eq(evidenceDocuments.id, evidenceRenditions.documentId))
            .where(
              and(
                eq(evidenceRenditions.id, input.id),
                eq(evidenceDocuments.userId, user.id),
                eq(storedFiles.userId, user.id),
              ),
            )
            .orderBy(desc(evidenceFileVersions.version))
            .limit(1)
        : await db
            .select({ file: storedFiles })
            .from(artifactVersions)
            .innerJoin(storedFiles, eq(storedFiles.id, artifactVersions.fileId))
            .innerJoin(artifacts, eq(artifacts.id, artifactVersions.artifactId))
            .where(
              and(
                eq(artifacts.id, input.id),
                eq(artifacts.userId, user.id),
                eq(storedFiles.userId, user.id),
              ),
            )
            .orderBy(desc(artifactVersions.version))
            .limit(1);

    if (!row) throw new Error("File content is unavailable.");
    const object = await getS3().get(row.file.url);
    const checksum = createHash("sha256").update(object.body).digest("hex");
    if (checksum !== row.file.checksum) throw new Error("File integrity verification failed.");
    return {
      body: object.body,
      byteSize: row.file.byteSize,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
    };
  },
);

export const appendDocument = createServerOnlyFn(
  async (input: z.output<typeof uploadDocumentSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
    const body = Uint8Array.from(Buffer.from(input.base64, "base64"));
    if (body.byteLength !== input.byteSize) throw new Error("Document byte size does not match.");
    const checksum = createHash("sha256").update(body).digest("hex");
    const s3 = getS3();
    const url = await s3.put({
      body,
      checksum,
      contentType: input.contentType,
      key: documentObjectKey(user.id, input.fileName),
    });

    try {
      return await db.transaction(async (transaction) => {
        const [file] = await transaction
          .insert(storedFiles)
          .values({
            byteSize: body.byteLength,
            checksum,
            contentType: input.contentType,
            originalName: input.fileName,
            url,
            userId: user.id,
          })
          .returning();

        let id: string;
        if (input.category === "Evidence") {
          const [document] = await transaction
            .insert(evidenceDocuments)
            .values({ name: input.name, userId: user.id })
            .returning();
          const [rendition] = await transaction
            .insert(evidenceRenditions)
            .values({
              certified: input.certified,
              documentId: document.id,
              kind: input.rendition === "Original" ? "original" : "translation",
              locale: input.language.toLowerCase() as ContentLocale,
            })
            .returning();
          await transaction
            .insert(evidenceFileVersions)
            .values({ fileId: file.id, renditionId: rendition.id, version: 1 });
          id = rendition.id;
        } else {
          const [artifact] = await transaction
            .insert(artifacts)
            .values({
              locale: input.language.toLowerCase() as ContentLocale,
              name: input.name,
              type: input.rendition === "Resume" ? "resume" : "motivation_letter",
              userId: user.id,
            })
            .returning();
          await transaction
            .insert(artifactVersions)
            .values({ artifactId: artifact.id, fileId: file.id, sourceSnapshot: {}, version: 1 });
          id = artifact.id;
        }
        await transaction.insert(activities).values({
          detail: `${input.name} · ${input.language}`,
          title: "Document uploaded",
          tone: "blue",
          userId: user.id,
        });
        const { base64: _base64, ...documentInput } = input;
        return {
          ...documentInput,
          id,
          updatedAt: toDateOnly(file.createdAt) ?? "",
          version: "v1",
        };
      });
    } catch (error) {
      await s3
        .delete(url)
        .catch((cleanupError) =>
          console.error("Could not remove an uncommitted document object", cleanupError),
        );
      throw error;
    }
  },
);

export const updateDocumentRecord = createServerOnlyFn(
  async (input: z.output<typeof updateDocumentSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
    if (input.category === "Evidence") {
      const [row] = await db
        .select({ document: evidenceDocuments, rendition: evidenceRenditions })
        .from(evidenceRenditions)
        .innerJoin(evidenceDocuments, eq(evidenceRenditions.documentId, evidenceDocuments.id))
        .where(and(eq(evidenceRenditions.id, input.id), eq(evidenceDocuments.userId, user.id)))
        .limit(1);
      if (!row) throw new Error("Document not found");
      await db.transaction(async (transaction) => {
        await transaction
          .update(evidenceDocuments)
          .set({ name: input.name, updatedAt: new Date() })
          .where(eq(evidenceDocuments.id, row.document.id));
        await transaction
          .update(evidenceRenditions)
          .set({
            certified: input.certified,
            kind: input.rendition === "Original" ? "original" : "translation",
            locale: input.language.toLowerCase() as ContentLocale,
            updatedAt: new Date(),
          })
          .where(eq(evidenceRenditions.id, input.id));
      });
    } else {
      const [artifact] = await db
        .select()
        .from(artifacts)
        .where(and(eq(artifacts.id, input.id), eq(artifacts.userId, user.id)))
        .limit(1);
      if (!artifact) throw new Error("Document not found");
      await db
        .update(artifacts)
        .set({
          locale: input.language.toLowerCase() as ContentLocale,
          name: input.name,
          type: input.rendition === "Resume" ? "resume" : "motivation_letter",
          updatedAt: new Date(),
        })
        .where(eq(artifacts.id, input.id));
    }
    return (
      (await readDocumentsForUser(user.id)).find((document) => document.id === input.id) ?? null
    );
  },
);

export const deleteDocumentRecord = createServerOnlyFn(
  async (input: z.output<typeof documentIdSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
    let urls: string[];
    if (input.category === "Evidence") {
      const [row] = await db
        .select({ document: evidenceDocuments, rendition: evidenceRenditions })
        .from(evidenceRenditions)
        .innerJoin(evidenceDocuments, eq(evidenceRenditions.documentId, evidenceDocuments.id))
        .where(and(eq(evidenceRenditions.id, input.id), eq(evidenceDocuments.userId, user.id)))
        .limit(1);
      if (!row) throw new Error("Document not found");
      urls = await db.transaction(async (transaction) => {
        const versions = await transaction
          .delete(evidenceFileVersions)
          .where(eq(evidenceFileVersions.renditionId, input.id))
          .returning({ fileId: evidenceFileVersions.fileId });
        await transaction.delete(evidenceRenditions).where(eq(evidenceRenditions.id, input.id));
        const siblings = await transaction
          .select({ id: evidenceRenditions.id })
          .from(evidenceRenditions)
          .where(eq(evidenceRenditions.documentId, row.document.id))
          .limit(1);
        if (!siblings.length)
          await transaction
            .delete(evidenceDocuments)
            .where(eq(evidenceDocuments.id, row.document.id));
        if (!versions.length) return [];
        const files = await transaction
          .delete(storedFiles)
          .where(
            inArray(
              storedFiles.id,
              versions.map((version) => version.fileId),
            ),
          )
          .returning({ url: storedFiles.url });
        return files.map((file) => file.url);
      });
    } else {
      const [artifact] = await db
        .select({ id: artifacts.id })
        .from(artifacts)
        .where(and(eq(artifacts.id, input.id), eq(artifacts.userId, user.id)))
        .limit(1);
      if (!artifact) throw new Error("Document not found");
      urls = await db.transaction(async (transaction) => {
        const versions = await transaction
          .delete(artifactVersions)
          .where(eq(artifactVersions.artifactId, input.id))
          .returning({ fileId: artifactVersions.fileId });
        await transaction.delete(artifacts).where(eq(artifacts.id, input.id));
        const fileIds = versions.flatMap((version) => (version.fileId ? [version.fileId] : []));
        if (!fileIds.length) return [];
        const files = await transaction
          .delete(storedFiles)
          .where(inArray(storedFiles.id, fileIds))
          .returning({ url: storedFiles.url });
        return files.map((file) => file.url);
      });
    }
    const s3 = getS3();
    await Promise.all(urls.map((url) => s3.delete(url)));
    return { id: input.id };
  },
);

function artifactRendition(type: typeof artifacts.$inferSelect.type): DocumentRendition {
  return type === "resume" ? "Resume" : "Motivation letter";
}

function documentObjectKey(userId: string, fileName: string) {
  const extension = fileName.match(/\.[a-z\d]{1,10}$/i)?.[0].toLowerCase() ?? "";
  return `documents/${userId}/${crypto.randomUUID()}${extension}`;
}
