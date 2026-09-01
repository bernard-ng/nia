import { z } from "zod";

import { entityIdSchema } from "~/core/api/contracts";

export const documentCategorySchema = z.enum(["Evidence", "Artifact"]);
export const documentLanguageSchema = z.enum(["EN", "FR"]);
export const documentRenditionSchema = z.enum([
  "Original",
  "Certified translation",
  "Resume",
  "Motivation letter",
]);
export const documentContentTypeSchema = z.enum([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
]);

export const documentIdSchema = z.object({
  category: documentCategorySchema,
  id: entityIdSchema,
});

export const uploadDocumentSchema = z.object({
  base64: z.string().min(1).max(7_100_000),
  byteSize: z
    .number()
    .int()
    .positive()
    .max(5 * 1024 * 1024),
  category: documentCategorySchema,
  certified: z.boolean(),
  contentType: documentContentTypeSchema,
  fileName: z.string().trim().min(1).max(240),
  language: documentLanguageSchema,
  name: z.string().trim().min(2).max(120),
  rendition: documentRenditionSchema,
});

export const updateDocumentSchema = z.object({
  category: documentCategorySchema,
  certified: z.boolean(),
  id: entityIdSchema,
  language: documentLanguageSchema,
  name: z.string().trim().min(2).max(120),
  rendition: documentRenditionSchema,
});

export type DocumentCategory = z.infer<typeof documentCategorySchema>;
export type DocumentLanguage = z.infer<typeof documentLanguageSchema>;
export type DocumentRendition = z.infer<typeof documentRenditionSchema>;

export type DocumentSummary = {
  byteSize: number;
  category: DocumentCategory;
  certified: boolean;
  contentType: string;
  fileName: string;
  id: string;
  language: DocumentLanguage;
  name: string;
  rendition: DocumentRendition;
  updatedAt: string;
  version: string;
};
