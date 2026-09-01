import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileContents,
  profileExperienceContents,
  profileExperienceLinks,
  profileExperiences,
  profileItemContents,
  profileItemLinks,
  profileItems,
  profileLinks,
  profiles,
  userLinks,
} from "~/core/lib/db/schema";
import type { ContentLocale, ProfileSummary } from "~/features/workspace/domain/types";

import {
  type WorkspaceDatabase,
  type WorkspaceUser,
  currentWorkspaceUser,
  findWorkspaceUser,
} from "./repository-context.server";

export async function readProfileDetail(
  db: WorkspaceDatabase,
  user: WorkspaceUser,
  profileId: string,
) {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.userId, user.id)))
    .limit(1);
  if (!profile) return null;
  const profileContentRows = await db
    .select()
    .from(profileContents)
    .where(eq(profileContents.profileId, profile.id));
  const experienceLinkRows = await db
    .select({ experience: profileExperiences })
    .from(profileExperienceLinks)
    .innerJoin(profileExperiences, eq(profileExperienceLinks.experienceId, profileExperiences.id))
    .where(
      and(eq(profileExperienceLinks.profileId, profile.id), eq(profileExperiences.userId, user.id)),
    )
    .orderBy(asc(profileExperienceLinks.position));
  const experienceRows = experienceLinkRows.map((row) => row.experience);
  const experienceIds = experienceRows.map((row) => row.id);
  const contentRows = experienceIds.length
    ? await db
        .select()
        .from(profileExperienceContents)
        .where(inArray(profileExperienceContents.experienceId, experienceIds))
    : [];
  const itemLinkRows = await db
    .select({ item: profileItems })
    .from(profileItemLinks)
    .innerJoin(profileItems, eq(profileItemLinks.itemId, profileItems.id))
    .where(and(eq(profileItemLinks.profileId, profile.id), eq(profileItems.userId, user.id)))
    .orderBy(asc(profileItems.kind), asc(profileItemLinks.position));
  const itemRows = itemLinkRows.map((row) => row.item);
  const itemIds = itemRows.map((row) => row.id);
  const itemContentRows = itemIds.length
    ? await db
        .select()
        .from(profileItemContents)
        .where(inArray(profileItemContents.itemId, itemIds))
    : [];
  const availableExperienceRows = (
    await db
      .select()
      .from(profileExperiences)
      .where(eq(profileExperiences.userId, user.id))
      .orderBy(desc(profileExperiences.current), desc(profileExperiences.startDate))
  ).filter((entry) => !experienceIds.includes(entry.id));
  const availableExperienceIds = availableExperienceRows.map((entry) => entry.id);
  const availableExperienceContents = availableExperienceIds.length
    ? await db
        .select()
        .from(profileExperienceContents)
        .where(inArray(profileExperienceContents.experienceId, availableExperienceIds))
    : [];
  const availableItemRows = (
    await db
      .select()
      .from(profileItems)
      .where(eq(profileItems.userId, user.id))
      .orderBy(asc(profileItems.kind), desc(profileItems.startDate))
  ).filter((entry) => !itemIds.includes(entry.id));
  const availableItemIds = availableItemRows.map((entry) => entry.id);
  const availableItemContents = availableItemIds.length
    ? await db
        .select()
        .from(profileItemContents)
        .where(inArray(profileItemContents.itemId, availableItemIds))
    : [];
  const selectedLinks = await db
    .select({ id: userLinks.id, label: userLinks.label, url: userLinks.url })
    .from(profileLinks)
    .innerJoin(userLinks, eq(profileLinks.userLinkId, userLinks.id))
    .where(and(eq(profileLinks.profileId, profile.id), eq(userLinks.userId, user.id)))
    .orderBy(asc(userLinks.position), asc(userLinks.createdAt));
  const primaryContent = localizedProfileContent(profileContentRows, profile.primaryLocale);

  return {
    availableExperience: availableExperienceRows.map((experience) => ({
      enTitle:
        availableExperienceContents.find(
          (content) => content.experienceId === experience.id && content.locale === "en",
        )?.title ?? "",
      frTitle:
        availableExperienceContents.find(
          (content) => content.experienceId === experience.id && content.locale === "fr",
        )?.title ?? "",
      id: experience.id,
      organization: experience.organization,
      period: experiencePeriod(experience.startDate, experience.endDate, experience.current),
    })),
    availableItems: availableItemRows.map((item) => ({
      enTitle:
        availableItemContents.find(
          (content) => content.itemId === item.id && content.locale === "en",
        )?.title ?? "",
      frTitle:
        availableItemContents.find(
          (content) => content.itemId === item.id && content.locale === "fr",
        )?.title ?? "",
      id: item.id,
      kind: item.kind,
      organization: item.organization,
    })),
    completeness: profile.completeness,
    content: {
      en: localizedProfileContent(profileContentRows, "en"),
      fr: localizedProfileContent(profileContentRows, "fr"),
    },
    experience: experienceRows.map((experience) => {
      const localized = contentRows.filter((content) => content.experienceId === experience.id);
      const content = (locale: ContentLocale) => {
        const value = localized.find((item) => item.locale === locale);
        return {
          status: value?.reviewed ? ("Reviewed" as const) : ("Draft" as const),
          summary: value?.summary ?? "",
          title: value?.title ?? "",
        };
      };
      return {
        current: experience.current,
        employmentType: experience.employmentType,
        en: content("en"),
        endDate: experience.endDate ?? "",
        fr: content("fr"),
        id: experience.id,
        location: experience.location,
        locationType: experience.locationType,
        organization: experience.organization,
        period: experiencePeriod(experience.startDate, experience.endDate, experience.current),
        skills: experience.skills,
        startDate: experience.startDate ?? "",
      };
    }),
    id: profile.id,
    identity: {
      email: user.email,
      fullName: user.name,
      links: selectedLinks,
      phoneNumber: user.phoneNumber,
      physicalAddress: user.physicalAddress,
    },
    items: itemRows.map((item) => {
      const localized = itemContentRows.filter((content) => content.itemId === item.id);
      const content = (locale: ContentLocale) => {
        const value = localized.find((entry) => entry.locale === locale);
        return {
          description: value?.description ?? "",
          details: value?.details ?? "",
          subtitle: value?.subtitle ?? "",
          title: value?.title ?? "",
        };
      };
      return {
        associatedWith: item.associatedWith,
        cause: item.cause,
        contributors: item.contributors,
        credentialId: item.credentialId,
        current: item.current,
        en: content("en"),
        endDate: item.endDate ?? "",
        fr: content("fr"),
        id: item.id,
        kind: item.kind,
        mediaUrls: item.mediaUrls,
        organization: item.organization,
        proficiency: item.proficiency,
        score: item.score,
        skills: item.skills,
        startDate: item.startDate ?? "",
        url: item.url,
      };
    }),
    name: primaryContent.name,
    primaryLocale: profile.primaryLocale,
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export async function readProfilesForUser(userId: string): Promise<ProfileSummary[]> {
  const db = getDatabase();
  const user = await findWorkspaceUser(db, userId);
  const rows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .orderBy(desc(profiles.updatedAt));
  const experiences = rows.length
    ? await db
        .select({ profileId: profileExperienceLinks.profileId })
        .from(profileExperienceLinks)
        .where(
          inArray(
            profileExperienceLinks.profileId,
            rows.map((row) => row.id),
          ),
        )
    : [];
  const contents = rows.length
    ? await db
        .select()
        .from(profileContents)
        .where(
          inArray(
            profileContents.profileId,
            rows.map((row) => row.id),
          ),
        )
    : [];
  return rows.map((profile) => {
    const localized = contents.filter((content) => content.profileId === profile.id);
    const content = localizedProfileContent(localized, profile.primaryLocale);
    return {
      completeness: profile.completeness,
      experienceCount: experiences.filter((item) => item.profileId === profile.id).length,
      fullName: user.name,
      headline: content.headline,
      id: profile.id,
      name: content.name,
      physicalAddress: user.physicalAddress,
      primaryLocale: profile.primaryLocale,
      summary: content.summary,
      updatedAt: profile.updatedAt.toISOString(),
    };
  });
}

export const readProfiles = createServerOnlyFn(async (): Promise<ProfileSummary[]> => {
  const user = await currentWorkspaceUser(getDatabase());
  return readProfilesForUser(user.id);
});

export async function readProfileForUser(userId: string, profileId: string) {
  const db = getDatabase();
  const user = await findWorkspaceUser(db, userId);
  return readProfileDetail(db, user, profileId);
}

export const readProfile = createServerOnlyFn(async (profileId: string) => {
  const user = await currentWorkspaceUser(getDatabase());
  return readProfileForUser(user.id, profileId);
});

function localizedProfileContent(
  rows: (typeof profileContents.$inferSelect)[],
  locale: ContentLocale,
) {
  const value = rows.find((row) => row.locale === locale);
  return {
    headline: value?.headline ?? "",
    name: value?.name ?? "",
    summary: value?.summary ?? "",
  };
}

function experiencePeriod(startDate: string | null, endDate: string | null, current: boolean) {
  const year = (value: string | null) => (value ? value.slice(0, 4) : "—");
  return `${year(startDate)} — ${current ? "Present" : year(endDate)}`;
}
