import { z } from "zod";

import { contentLocaleSchema, entityIdSchema } from "~/core/api/contracts";
import {
  applicationDetailSchema,
  applicationSummarySchema,
} from "~/features/applications/application.contracts";
import { profileItemKindSchema } from "~/features/career/career.contracts";
import { opportunitySchema } from "~/features/opportunities/opportunity.contracts";
import { profileSummarySchema } from "~/features/profile/profile.contracts";

export const readOnlyAnnotations = {
  destructiveHint: false,
  openWorldHint: false,
  readOnlyHint: true,
} as const;

export const writeAnnotations = {
  destructiveHint: false,
  openWorldHint: false,
  readOnlyHint: false,
} as const;

export const destructiveWriteAnnotations = {
  destructiveHint: true,
  openWorldHint: false,
  readOnlyHint: false,
} as const;

export const applicationPageSchema = z.object({
  applications: z.array(applicationSummarySchema),
  hasMore: z.boolean(),
  nextOffset: z.number().int().nullable(),
  total: z.number().int().nonnegative(),
});

export const opportunityPageSchema = z.object({
  hasMore: z.boolean(),
  nextOffset: z.number().int().nullable(),
  opportunities: z.array(opportunitySchema),
  total: z.number().int().nonnegative(),
});

export const profilePageSchema = z.object({
  hasMore: z.boolean(),
  nextOffset: z.number().int().nullable(),
  profiles: z.array(profileSummarySchema),
  total: z.number().int().nonnegative(),
});

const localizedProfileContentSchema = z.object({
  headline: z.string(),
  name: z.string(),
  summary: z.string(),
});

const localizedExperienceContentSchema = z.object({
  status: z.enum(["Reviewed", "Draft"]),
  summary: z.string(),
  title: z.string(),
});

const localizedItemContentSchema = z.object({
  description: z.string(),
  details: z.string(),
  subtitle: z.string(),
  title: z.string(),
});

export const profileDetailSchema = z.object({
  completeness: z.number().int(),
  content: z.object({ en: localizedProfileContentSchema, fr: localizedProfileContentSchema }),
  experience: z.array(
    z.object({
      current: z.boolean(),
      employmentType: z.string(),
      en: localizedExperienceContentSchema,
      endDate: z.string(),
      fr: localizedExperienceContentSchema,
      id: entityIdSchema,
      location: z.string(),
      locationType: z.string(),
      organization: z.string(),
      period: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
    }),
  ),
  id: entityIdSchema,
  identity: z.object({
    email: z.email(),
    fullName: z.string(),
    links: z.array(z.object({ id: entityIdSchema, label: z.string(), url: z.url() })),
    phoneNumber: z.string(),
    physicalAddress: z.string(),
  }),
  items: z.array(
    z.object({
      current: z.boolean(),
      en: localizedItemContentSchema,
      endDate: z.string(),
      fr: localizedItemContentSchema,
      id: entityIdSchema,
      kind: profileItemKindSchema,
      organization: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
      url: z.string(),
    }),
  ),
  name: z.string(),
  primaryLocale: contentLocaleSchema,
  updatedAt: z.string(),
});

export const careerLibrarySchema = z.object({
  experiences: z.array(
    z.object({
      current: z.boolean(),
      employmentType: z.string(),
      en: z.object({ summary: z.string(), title: z.string() }),
      endDate: z.string(),
      fr: z.object({ summary: z.string(), title: z.string() }),
      id: entityIdSchema,
      linkedProfileCount: z.number().int().nonnegative(),
      location: z.string(),
      locationType: z.string(),
      organization: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
    }),
  ),
  items: z.array(
    z.object({
      associatedWith: z.string(),
      cause: z.string(),
      contributors: z.array(z.string()),
      credentialId: z.string(),
      current: z.boolean(),
      en: localizedItemContentSchema,
      endDate: z.string(),
      fr: localizedItemContentSchema,
      id: entityIdSchema,
      kind: profileItemKindSchema,
      linkedProfileCount: z.number().int().nonnegative(),
      mediaUrls: z.array(z.string()),
      organization: z.string(),
      proficiency: z.string(),
      score: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
      url: z.string(),
    }),
  ),
});

export const applicationResultSchema = z.object({ application: applicationDetailSchema });
export const opportunityResultSchema = z.object({ opportunity: opportunitySchema });
export const profileResultSchema = z.object({ profile: profileDetailSchema });
export const deletedResultSchema = z.object({ id: entityIdSchema });

export function includesQuery(values: Array<string | null | undefined>, query: string) {
  if (!query) return true;
  const normalized = query.toLocaleLowerCase();
  return values.some((value) => value?.toLocaleLowerCase().includes(normalized));
}

export function page<T>(items: T[], offset: number, limit: number) {
  const values = items.slice(offset, offset + limit);
  return {
    hasMore: offset + values.length < items.length,
    items: values,
    nextOffset: offset + values.length < items.length ? offset + values.length : null,
    total: items.length,
  };
}

export function result(structuredContent: Record<string, unknown>, text: string) {
  return { content: [{ text, type: "text" as const }], structuredContent };
}

type ProjectableProfile = z.infer<typeof profileDetailSchema> & {
  availableExperience?: unknown;
  availableItems?: unknown;
};

export function projectProfile(profile: ProjectableProfile) {
  return {
    completeness: profile.completeness,
    content: profile.content,
    experience: profile.experience,
    id: profile.id,
    identity: profile.identity,
    items: profile.items.map((item) => ({
      current: item.current,
      en: item.en,
      endDate: item.endDate,
      fr: item.fr,
      id: item.id,
      kind: item.kind,
      organization: item.organization,
      skills: item.skills,
      startDate: item.startDate,
      url: item.url,
    })),
    name: profile.name,
    primaryLocale: profile.primaryLocale,
    updatedAt: profile.updatedAt,
  };
}
