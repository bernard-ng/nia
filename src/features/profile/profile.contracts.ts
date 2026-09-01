import { z } from "zod";

import { type ContentLocale, contentLocaleSchema, entityIdSchema } from "~/core/api/contracts";
import {
  PROFILE_ITEM_KINDS,
  type ProfileItemKind,
  careerExperienceInputSchema,
  careerItemInputSchema,
} from "~/features/career/career.contracts";

export const profileInputSchema = z
  .object({
    enHeadline: z.string().trim().max(160),
    enName: z.string().trim().max(120),
    enSummary: z.string().trim().max(4_000),
    frHeadline: z.string().trim().max(160),
    frName: z.string().trim().max(120),
    frSummary: z.string().trim().max(4_000),
    primaryLocale: contentLocaleSchema,
    selectedLinkIds: z.array(entityIdSchema).max(12),
  })
  .superRefine((value, context) => {
    const name = value.primaryLocale === "en" ? value.enName : value.frName;
    const headline = value.primaryLocale === "en" ? value.enHeadline : value.frHeadline;
    if (name.length < 2)
      context.addIssue({
        code: "custom",
        message: "The primary language needs a profile name.",
        path: [value.primaryLocale === "en" ? "enName" : "frName"],
      });
    if (headline.length < 2)
      context.addIssue({
        code: "custom",
        message: "The primary language needs a professional headline.",
        path: [value.primaryLocale === "en" ? "enHeadline" : "frHeadline"],
      });
  });

export const updateProfileSchema = profileInputSchema.safeExtend({ id: entityIdSchema });
export const profileItemLinkSchema = z.object({
  itemId: entityIdSchema,
  profileId: entityIdSchema,
});
export const profileExperienceLinkSchema = z.object({
  experienceId: entityIdSchema,
  profileId: entityIdSchema,
});
export const createProfileItemSchema = careerItemInputSchema.safeExtend({
  profileId: entityIdSchema,
});
export const createProfileExperienceSchema = careerExperienceInputSchema.safeExtend({
  profileId: entityIdSchema,
});

export const profileSummarySchema = z.object({
  completeness: z.number().int(),
  experienceCount: z.number().int().nonnegative(),
  headline: z.string(),
  id: entityIdSchema,
  name: z.string(),
  primaryLocale: contentLocaleSchema,
  summary: z.string(),
  updatedAt: z.string(),
});

export const exportProfileResumeSchema = z.object({
  id: entityIdSchema,
  includedExperienceIds: z.array(entityIdSchema).max(100),
  includedItemIds: z.array(entityIdSchema).max(250),
  includedSections: z.array(z.enum(["summary", "experience", ...PROFILE_ITEM_KINDS])).max(20),
  locale: contentLocaleSchema,
});

export type ResumeSectionKey = "summary" | "experience" | ProfileItemKind;

export type ProfileSummary = {
  completeness: number;
  experienceCount: number;
  fullName: string;
  headline: string;
  id: string;
  name: string;
  physicalAddress: string;
  primaryLocale: ContentLocale;
  summary: string;
  updatedAt: string;
};
