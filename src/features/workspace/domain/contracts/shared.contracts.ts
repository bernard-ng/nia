import { z } from "zod";

export const CONTENT_LOCALES = ["en", "fr"] as const;
export const APPLICATION_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const APPLICATION_STATUSES = [
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "accepted",
] as const;
export const OPPORTUNITY_STATUSES = ["open", "closed"] as const;
export const OPPORTUNITY_TYPES = [
  "job",
  "university",
  "scholarship",
  "fellowship",
  "grant",
  "conference",
  "programme",
] as const;
export const PROFILE_ITEM_KINDS = [
  "education",
  "skill",
  "certification",
  "project",
  "course",
  "volunteer",
  "publication",
  "patent",
  "honor_award",
  "test_score",
  "language",
  "organization",
  "service",
  "career_break",
  "cause",
] as const;

export const contentLocaleSchema = z.enum(CONTENT_LOCALES);
export const applicationPrioritySchema = z.enum(APPLICATION_PRIORITIES);
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);
export const opportunityStatusSchema = z.enum(OPPORTUNITY_STATUSES);
export const opportunityTypeSchema = z.enum(OPPORTUNITY_TYPES);
export const profileItemKindSchema = z.enum(PROFILE_ITEM_KINDS);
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
