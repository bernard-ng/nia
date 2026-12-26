import { z } from "zod";

import { contentLocaleSchema } from "~/core/api/contracts";

import { opportunityStatusSchema, opportunityTypeSchema } from "../opportunity.contracts";

export const opportunitySearchSchema = z.object({
  language: z.array(contentLocaleSchema).catch([]).default([]),
  organization: z.array(z.string().trim().min(1).max(120)).max(30).catch([]).default([]),
  q: z.string().trim().max(80).catch("").default(""),
  tab: z
    .enum(["all", ...opportunityStatusSchema.options])
    .catch("open")
    .default("open"),
  type: z.array(opportunityTypeSchema).catch([]).default([]),
});

export const opportunityDetailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "application"]).catch("overview").default("overview"),
});

export type OpportunitySearch = z.infer<typeof opportunitySearchSchema>;
