import { createServerOnlyFn } from "@tanstack/react-start";
import { and, eq, inArray } from "drizzle-orm";
import type { z } from "zod";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileContents,
  profileLinks,
  profiles,
  userLinks,
  workspaceActivities,
} from "~/core/lib/db/schema";
import type {
  profileInputSchema,
  updateProfileSchema,
} from "~/features/workspace/domain/contracts";
import type { ContentLocale } from "~/features/workspace/domain/types";

import { readProfileDetail } from "./profile-read.repository.server";
import { type WorkspaceTransaction, currentWorkspaceUser } from "./repository-context.server";

export const createProfileRecord = createServerOnlyFn(
  async (input: z.output<typeof profileInputSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    const primary = localizedProfileInput(input, input.primaryLocale);
    const profileId = await db.transaction(async (transaction) => {
      const [created] = await transaction
        .insert(profiles)
        .values({
          completeness: 20,
          primaryLocale: input.primaryLocale,
          userId: user.id,
        })
        .returning({ id: profiles.id });
      await transaction.insert(profileContents).values(profileContentValues(created.id, input));
      await replaceProfileLinks(transaction, user.id, created.id, input.selectedLinkIds);
      await transaction.insert(workspaceActivities).values({
        detail: primary.name,
        title: "Profile created",
        tone: "violet",
        userId: user.id,
      });
      return created.id;
    });
    return readProfileDetail(db, user, profileId);
  },
);

export const updateProfileRecord = createServerOnlyFn(
  async (input: z.output<typeof updateProfileSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    const primary = localizedProfileInput(input, input.primaryLocale);
    await db.transaction(async (transaction) => {
      const [updated] = await transaction
        .update(profiles)
        .set({ primaryLocale: input.primaryLocale, updatedAt: new Date() })
        .where(and(eq(profiles.id, input.id), eq(profiles.userId, user.id)))
        .returning({ id: profiles.id });
      if (!updated) throw new Error("Profile not found");
      for (const value of profileContentValues(updated.id, input))
        await transaction
          .insert(profileContents)
          .values(value)
          .onConflictDoUpdate({
            set: {
              headline: value.headline,
              name: value.name,
              summary: value.summary,
              updatedAt: new Date(),
            },
            target: [profileContents.profileId, profileContents.locale],
          });
      await replaceProfileLinks(transaction, user.id, updated.id, input.selectedLinkIds);
      await transaction.insert(workspaceActivities).values({
        detail: primary.name,
        title: "Profile updated",
        tone: "green",
        userId: user.id,
      });
    });
    return readProfileDetail(db, user, input.id);
  },
);

export const deleteProfileRecord = createServerOnlyFn(async (profileId: string) => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  const current = await readProfileDetail(db, user, profileId);
  if (!current) throw new Error("Profile not found");
  return db.transaction(async (transaction) => {
    const [deleted] = await transaction
      .delete(profiles)
      .where(and(eq(profiles.id, profileId), eq(profiles.userId, user.id)))
      .returning({ id: profiles.id });
    if (!deleted) throw new Error("Profile not found");
    await transaction.insert(workspaceActivities).values({
      detail: current.name,
      title: "Profile deleted",
      tone: "amber",
      userId: user.id,
    });
    return deleted;
  });
});

function localizedProfileInput(
  input: {
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
  },
  locale: ContentLocale,
) {
  return locale === "en"
    ? { headline: input.enHeadline, name: input.enName, summary: input.enSummary }
    : { headline: input.frHeadline, name: input.frName, summary: input.frSummary };
}

function profileContentValues(
  profileId: string,
  input: {
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
  },
) {
  return [
    {
      headline: input.enHeadline,
      locale: "en" as const,
      name: input.enName,
      profileId,
      summary: input.enSummary,
    },
    {
      headline: input.frHeadline,
      locale: "fr" as const,
      name: input.frName,
      profileId,
      summary: input.frSummary,
    },
  ];
}

async function replaceProfileLinks(
  transaction: WorkspaceTransaction,
  userId: string,
  profileId: string,
  selectedLinkIds: string[],
) {
  await transaction.delete(profileLinks).where(eq(profileLinks.profileId, profileId));
  if (!selectedLinkIds.length) return;
  const ownedLinks = await transaction
    .select({ id: userLinks.id })
    .from(userLinks)
    .where(and(eq(userLinks.userId, userId), inArray(userLinks.id, selectedLinkIds)));
  if (ownedLinks.length)
    await transaction
      .insert(profileLinks)
      .values(ownedLinks.map((link) => ({ profileId, userLinkId: link.id })));
}
