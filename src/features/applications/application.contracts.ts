import { z } from "zod";

import { contentLocaleSchema, entityIdSchema, paginationInputSchema } from "~/core/api/contracts";
import { opportunityTypeSchema } from "~/features/opportunities/opportunity.contracts";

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

export const applicationPrioritySchema = z.enum(APPLICATION_PRIORITIES);
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

export const applicationSummarySchema = z.object({
  accent: z.string(),
  completedRequirements: z.number().int().nonnegative(),
  deadline: z.string().nullable(),
  id: entityIdSchema,
  locale: contentLocaleSchema,
  nextAction: z.string(),
  opportunityId: entityIdSchema,
  organization: z.string(),
  priority: applicationPrioritySchema,
  profileId: entityIdSchema.nullable(),
  profileName: z.string().nullable(),
  requirementCount: z.number().int().nonnegative(),
  status: applicationStatusSchema,
  title: z.string(),
  type: opportunityTypeSchema,
});

export const applicationDetailSchema = applicationSummarySchema.extend({
  notes: z.string(),
  requirements: z.array(
    z.object({
      complete: z.boolean(),
      detail: z.string(),
      id: entityIdSchema,
      title: z.string(),
      warning: z.string().optional(),
    }),
  ),
  timeline: z.array(
    z.object({ date: z.string(), detail: z.string(), id: z.string(), title: z.string() }),
  ),
});

export const createApplicationSchema = z.object({
  locale: contentLocaleSchema,
  opportunityId: entityIdSchema,
  priority: applicationPrioritySchema,
  profileId: entityIdSchema,
});

export const updateApplicationSchema = z.object({
  id: entityIdSchema,
  locale: contentLocaleSchema,
  nextAction: z.string().trim().max(240),
  notes: z.string().trim().max(10_000),
  priority: applicationPrioritySchema,
  profileId: entityIdSchema,
  status: applicationStatusSchema,
});

export const updateApplicationDetailsSchema = updateApplicationSchema.omit({ status: true });

export const setApplicationStatusSchema = z.object({
  id: entityIdSchema,
  status: applicationStatusSchema,
});

export const listApplicationsSchema = paginationInputSchema.extend({
  priority: applicationPrioritySchema.optional(),
  query: z.string().trim().max(120).default(""),
  status: applicationStatusSchema.optional(),
});

export const applicationFilterSchema = z.discriminatedUnion("type", [
  z.object({
    columnId: z.enum(["status", "priority", "type", "organization", "locale"]),
    operator: z.enum(["is", "is not", "is any of", "is none of"]),
    type: z.literal("option"),
    values: z.array(z.string().trim().min(1).max(120)).max(32),
  }),
  z.object({
    columnId: z.literal("deadline"),
    operator: z.enum([
      "is",
      "is not",
      "is before",
      "is on or after",
      "is after",
      "is on or before",
      "is between",
      "is not between",
    ]),
    type: z.literal("date"),
    values: z.array(z.iso.date()).min(1).max(2),
  }),
  z.object({
    columnId: z.literal("completion"),
    operator: z.enum([
      "is",
      "is not",
      "is less than",
      "is greater than or equal to",
      "is greater than",
      "is less than or equal to",
      "is between",
      "is not between",
    ]),
    type: z.literal("number"),
    values: z.array(z.number().finite().min(0).max(100)).min(1).max(2),
  }),
  z.object({
    columnId: z.literal("nextAction"),
    operator: z.enum(["contains", "does not contain"]),
    type: z.literal("text"),
    values: z.array(z.string().trim().min(1).max(120)).length(1),
  }),
]);

export const applicationSearchSchema = z.object({
  filters: z.array(applicationFilterSchema).max(12).catch([]).default([]),
  q: z.string().trim().max(80).catch("").default(""),
  tab: z.enum(["all", "preparing", "submitted"]).catch("all").default("all"),
  view: z.enum(["list", "board"]).catch("list").default("list"),
});

export const applicationDetailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "requirements"]).catch("overview").default("overview"),
});

export const createRequirementSchema = z.object({
  applicationId: entityIdSchema,
  description: z.string().trim().max(500),
  title: z.string().trim().min(1, "Say what is required.").max(160),
});

export const setRequirementCompletedSchema = z.object({
  applicationId: entityIdSchema,
  completed: z.boolean(),
  requirementId: entityIdSchema,
});

export const deleteRequirementSchema = z.object({
  applicationId: entityIdSchema,
  requirementId: entityIdSchema,
});

export type ApplicationPriority = z.infer<typeof applicationPrioritySchema>;
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
export type ApplicationSummary = z.infer<typeof applicationSummarySchema>;

export type ApplicationDetail = z.infer<typeof applicationDetailSchema>;

export type ApplicationFilter = z.infer<typeof applicationFilterSchema>;

export type ApplicationSearch = z.infer<typeof applicationSearchSchema>;
