import { z } from "zod";

export const CONTENT_LOCALES = ["en", "fr"] as const;

export const contentLocaleSchema = z.enum(CONTENT_LOCALES);
export const entityIdSchema = z.uuid();
export const entityIdInputSchema = z.object({ id: entityIdSchema });
export const optionalDateSchema = z.union([z.iso.date(), z.null()]);

export const paginationInputSchema = z.object({
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).max(10_000).default(0),
});

export type Page<T> = {
  hasMore: boolean;
  items: T[];
  nextOffset: number | null;
  total: number;
};

export function paginate<T>(items: T[], offset: number, limit: number): Page<T> {
  const values = items.slice(offset, offset + limit);
  return {
    hasMore: offset + values.length < items.length,
    items: values,
    nextOffset: offset + values.length < items.length ? offset + values.length : null,
    total: items.length,
  };
}

export type ContentLocale = z.infer<typeof contentLocaleSchema>;
