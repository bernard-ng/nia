import { z } from "zod";

const OPPORTUNITY_TABS = ["open", "closed", "all"] as const;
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
const OPPORTUNITY_LOCALES = ["en", "fr"] as const;

export const opportunitySearchSchema = z.object({
  language: z.array(z.enum(OPPORTUNITY_LOCALES)).catch([]).default([]),
  organization: z.array(z.string().trim().min(1).max(120)).max(30).catch([]).default([]),
  status: z.array(z.enum(OPPORTUNITY_STATUSES)).catch([]).default([]),
  tab: z.enum(OPPORTUNITY_TABS).catch("open").default("open"),
  type: z.array(z.enum(OPPORTUNITY_TYPES)).catch([]).default([]),
});

export const opportunityDetailSearchSchema = z.object({
  tab: z.enum(["overview", "activity", "application"]).catch("overview").default("overview"),
});

export type OpportunitySearch = z.infer<typeof opportunitySearchSchema>;
