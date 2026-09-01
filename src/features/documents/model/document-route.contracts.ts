import { z } from "zod";

const DOCUMENT_TABS = ["all", "Evidence", "Artifact"] as const;
export const DOCUMENT_CATEGORIES = ["Evidence", "Artifact"] as const;
export const DOCUMENT_LANGUAGES = ["EN", "FR"] as const;
export const DOCUMENT_RENDITIONS = [
  "Original",
  "Certified translation",
  "Resume",
  "Motivation letter",
] as const;
const DOCUMENT_CERTIFICATIONS = ["certified", "standard"] as const;
const DOCUMENT_SORTS = [
  "name-asc",
  "name-desc",
  "updated-desc",
  "updated-asc",
  "version-desc",
  "version-asc",
] as const;

export const documentsSearchSchema = z.object({
  category: z.array(z.enum(DOCUMENT_CATEGORIES)).catch([]).default([]),
  certification: z.array(z.enum(DOCUMENT_CERTIFICATIONS)).catch([]).default([]),
  language: z.array(z.enum(DOCUMENT_LANGUAGES)).catch([]).default([]),
  rendition: z.array(z.enum(DOCUMENT_RENDITIONS)).catch([]).default([]),
  sort: z.enum(DOCUMENT_SORTS).catch("name-asc").default("name-asc"),
  tab: z.enum(DOCUMENT_TABS).catch("all").default("all"),
});

export type DocumentSearch = z.infer<typeof documentsSearchSchema>;
