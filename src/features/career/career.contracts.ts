import { z } from "zod";

import { entityIdSchema, optionalDateSchema } from "~/core/api/contracts";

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

export const profileItemKindSchema = z.enum(PROFILE_ITEM_KINDS);

export const careerItemInputSchema = z
  .object({
    associatedWith: z.string().trim().max(160),
    cause: z.string().trim().max(160),
    contributors: z.string().trim().max(2_000),
    credentialId: z.string().trim().max(120),
    current: z.boolean(),
    enDescription: z.string().trim().max(4_000),
    enDetails: z.string().trim().max(2_000),
    endDate: optionalDateSchema,
    enSubtitle: z.string().trim().max(240),
    enTitle: z.string().trim().max(240),
    frDescription: z.string().trim().max(4_000),
    frDetails: z.string().trim().max(2_000),
    frSubtitle: z.string().trim().max(240),
    frTitle: z.string().trim().max(240),
    kind: profileItemKindSchema,
    mediaUrls: z.string().trim().max(4_000),
    organization: z.string().trim().max(240),
    proficiency: z.string().trim().max(120),
    score: z.string().trim().max(120),
    skills: z.string().trim().max(2_000),
    startDate: optionalDateSchema,
    url: z.union([z.literal(""), z.url().max(500)], "Enter a full address, with https://."),
  })
  .superRefine((value, context) => {
    if (value.enTitle.length < 1 && value.frTitle.length < 1)
      context.addIssue({
        code: "custom",
        message: "Add a title in at least one language.",
        path: ["enTitle"],
      });
  });

export const careerExperienceInputSchema = z
  .object({
    current: z.boolean(),
    employmentType: z.string().trim().max(80),
    endDate: optionalDateSchema,
    enSummary: z.string().trim().max(2_000),
    enTitle: z.string().trim().max(160),
    frSummary: z.string().trim().max(2_000),
    frTitle: z.string().trim().max(160),
    location: z.string().trim().max(160),
    locationType: z.string().trim().max(80),
    organization: z.string().trim().min(2, "Add an organization.").max(160),
    skills: z.string().trim().max(2_000),
    startDate: z.iso.date("Choose a start date."),
  })
  .superRefine((value, context) => {
    if (!value.enTitle && !value.frTitle)
      context.addIssue({
        code: "custom",
        message: "Add a title in at least one language.",
        path: ["enTitle"],
      });
  });

export const updateCareerItemSchema = z.object({
  id: entityIdSchema,
  value: careerItemInputSchema,
});
export const updateCareerExperienceSchema = z.object({
  id: entityIdSchema,
  value: careerExperienceInputSchema,
});

export type ProfileItemKind = z.infer<typeof profileItemKindSchema>;
