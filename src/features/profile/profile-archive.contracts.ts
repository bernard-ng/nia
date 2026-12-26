import { z } from "zod";

import { contentLocaleSchema, entityIdSchema } from "~/core/api/contracts";
import { profileItemKindSchema } from "~/features/career/career.contracts";

const keySchema = z.string().min(1).max(200);
const dateSchema = z.iso.date().nullable().optional();
const urlSchema = z.url().max(500);

const archiveLinkSchema = z.object({
  key: keySchema,
  label: z.string().min(1).max(120),
  url: urlSchema,
});

const archiveProfileContentSchema = z.object({
  headline: z.string().max(500).default(""),
  locale: contentLocaleSchema,
  name: z.string().min(1).max(240),
  summary: z.string().max(10_000).default(""),
});

const archiveExperienceSchema = z.object({
  contents: z
    .array(
      z.object({
        locale: contentLocaleSchema,
        reviewed: z.boolean().default(true),
        summary: z.string().max(10_000).nullable().default(""),
        title: z.string().min(1).max(500),
      }),
    )
    .min(1),
  current: z.boolean().default(false),
  employmentType: z.string().max(240).default(""),
  endDate: dateSchema,
  key: keySchema,
  location: z.string().max(240).default(""),
  locationType: z.string().max(240).default(""),
  organization: z.string().min(1).max(500),
  skills: z.array(z.string().max(2_000)).max(200).default([]),
  startDate: dateSchema,
});

const archiveItemSchema = z.object({
  associatedWith: z.string().max(500).default(""),
  cause: z.string().max(500).default(""),
  contents: z
    .array(
      z.object({
        description: z.string().max(10_000).default(""),
        details: z.string().max(10_000).default(""),
        locale: contentLocaleSchema,
        subtitle: z.string().max(500).default(""),
        title: z.string().min(1).max(500),
      }),
    )
    .min(1),
  contributors: z.array(z.string().max(2_000)).max(200).default([]),
  credentialId: z.string().max(240).default(""),
  current: z.boolean().default(false),
  endDate: dateSchema,
  key: keySchema,
  kind: profileItemKindSchema,
  mediaUrls: z.array(z.string().max(4_000)).max(200).default([]),
  organization: z.string().max(500).default(""),
  proficiency: z.string().max(240).default(""),
  score: z.string().max(240).default(""),
  skills: z.array(z.string().max(2_000)).max(200).default([]),
  startDate: dateSchema,
  url: z.union([urlSchema, z.literal("")]).default(""),
});

const archiveProfileSchema = z.object({
  completeness: z.number().int().min(0).max(100).default(0),
  contents: z.array(archiveProfileContentSchema).min(1),
  experiences: z.array(archiveExperienceSchema).max(200).default([]),
  items: z.array(archiveItemSchema).max(1_000).default([]),
  key: keySchema,
  linkKeys: z.array(keySchema).default([]),
  primaryLocale: contentLocaleSchema.default("en"),
});

/**
 * The format of `data.json`: the contact details, the links and the profiles of one person, with the career entries of
 * each profile. A `key` names a record from one import to the next, so importing a file twice updates its records.
 */
export const profileArchiveSchema = z
  .object({
    links: z.array(archiveLinkSchema).max(100).default([]),
    ownerEmail: z.email(),
    profiles: z.array(archiveProfileSchema).max(50),
    user: z
      .object({
        image: z.union([z.url(), z.literal("")]).optional(),
        name: z.string().min(1).max(240).optional(),
        onboardingCompleted: z.boolean().optional(),
        phoneNumber: z.string().max(240).optional(),
        physicalAddress: z.string().max(500).optional(),
      })
      .default({}),
    version: z.literal(1),
  })
  .superRefine(({ links, profiles }, context) => {
    const linkKeys = new Set(links.map(({ key }) => key));

    for (const [index, profile] of profiles.entries()) {
      const unknownKey = profile.linkKeys.find((key) => !linkKeys.has(key));

      if (unknownKey !== undefined) {
        context.addIssue({
          code: "custom",
          message: `"${unknownKey}" is not the key of a link of this file.`,
          path: ["profiles", index, "linkKeys"],
        });
      }
    }
  });

/** Without an id, the export holds every profile. */
export const exportProfileArchiveSchema = z.object({ profileId: entityIdSchema.optional() });

export type ProfileArchive = z.infer<typeof profileArchiveSchema>;
export type ProfileArchiveProfile = ProfileArchive["profiles"][number];
export type ProfileArchiveExperience = ProfileArchiveProfile["experiences"][number];
export type ProfileArchiveItem = ProfileArchiveProfile["items"][number];
