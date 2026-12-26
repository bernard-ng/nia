import { z } from "zod";

import { contentLocaleSchema, entityIdSchema, paginationInputSchema } from "~/core/api/contracts";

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

export const opportunityStatusSchema = z.enum(OPPORTUNITY_STATUSES);
export const opportunityTypeSchema = z.enum(OPPORTUNITY_TYPES);

export const opportunitySchema = z.object({
  deadline: z.string(),
  description: z.string(),
  id: entityIdSchema,
  location: z.string(),
  organization: z.string(),
  sourceLocale: contentLocaleSchema,
  status: opportunityStatusSchema,
  title: z.string(),
  type: opportunityTypeSchema,
});

export const createOpportunitySchema = z.object({
  deadline: z.iso.date("Choose a deadline."),
  description: z.string().trim().min(2, "Add a description.").max(10_000),
  location: z.string().trim().min(2, "Add a location.").max(120),
  organization: z.string().trim().min(2, "Add an organization.").max(120),
  sourceLocale: contentLocaleSchema,
  title: z.string().trim().min(2, "Add a title.").max(120),
  type: opportunityTypeSchema,
});

export const updateOpportunitySchema = createOpportunitySchema.extend({
  id: entityIdSchema,
  status: opportunityStatusSchema,
});

export const updateOpportunityDetailsSchema = updateOpportunitySchema.omit({ status: true });

export const setOpportunityStatusSchema = z.object({
  id: entityIdSchema,
  status: opportunityStatusSchema,
});

export const listOpportunitiesSchema = paginationInputSchema.extend({
  query: z.string().trim().max(120).default(""),
  status: opportunityStatusSchema.optional(),
});

export type OpportunityStatus = z.infer<typeof opportunityStatusSchema>;
export type OpportunityType = z.infer<typeof opportunityTypeSchema>;
export type OpportunitySummary = z.infer<typeof opportunitySchema>;
