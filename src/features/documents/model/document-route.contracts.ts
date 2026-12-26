import { z } from "zod";

import {
  documentCategorySchema,
  documentLanguageSchema,
  documentRenditionSchema,
} from "../document.contracts";

export const documentsSearchSchema = z.object({
  certification: z
    .array(z.enum(["certified", "standard"]))
    .catch([])
    .default([]),
  language: z.array(documentLanguageSchema).catch([]).default([]),
  q: z.string().trim().max(80).catch("").default(""),
  rendition: z.array(documentRenditionSchema).catch([]).default([]),
  tab: z
    .enum(["all", ...documentCategorySchema.options])
    .catch("all")
    .default("all"),
});

export type DocumentSearch = z.infer<typeof documentsSearchSchema>;
