import { z } from "zod";

import { optionalDateSchema } from "~/core/api/contracts";

export const onboardingCareerSchema = z
  .object({
    education: z
      .object({
        enDegree: z.string().trim().max(160),
        enDescription: z.string().trim().max(2_000),
        endDate: optionalDateSchema,
        enField: z.string().trim().max(160),
        frDegree: z.string().trim().max(160),
        frDescription: z.string().trim().max(2_000),
        frField: z.string().trim().max(160),
        grade: z.string().trim().max(80),
        school: z.string().trim().min(2, "Add the school.").max(200),
        startDate: optionalDateSchema,
      })
      .nullable(),
    experience: z
      .object({
        current: z.boolean(),
        employmentType: z.string().trim().max(80),
        endDate: optionalDateSchema,
        enSummary: z.string().trim().max(2_000),
        enTitle: z.string().trim().min(2, "Add the role in English.").max(160),
        frSummary: z.string().trim().max(2_000),
        frTitle: z.string().trim().max(160),
        location: z.string().trim().max(200),
        locationType: z.string().trim().max(80),
        organization: z.string().trim().min(2, "Add the organization.").max(200),
        skills: z.string().trim().max(1_000),
        startDate: optionalDateSchema,
      })
      .nullable(),
    skills: z.string().trim().max(2_000),
  })
  .superRefine((value, context) => {
    if (!value.education && !value.experience && !value.skills)
      context.addIssue({
        code: "custom",
        message: "Add an experience, education, or at least one skill to continue.",
        path: ["skills"],
      });
  });
