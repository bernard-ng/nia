import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { type Database, findUser, recordActivity } from "~/core/api/repository.server";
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

import type { ProfileArchive } from "./profile-archive.contracts";
import { writeProfileArchive } from "./server/profile-archive-import.server";

export async function importProfileArchiveForUser(userId: string, archive: ProfileArchive) {
  const db = getDatabase();
  const user = await findUser(db, userId);

  await writeProfileArchive(db, user, archive);
  await recordActivity(
    db,
    user.id,
    "Profiles imported",
    archive.profiles.map(({ contents }) => contents[0].name).join(", "),
    "violet",
  );
}

/** Reads an account in the format that `importProfileArchiveForUser` takes. The ids of the records are the keys. */
export async function readProfileArchiveForUser(
  userId: string,
  profileId?: string,
): Promise<ProfileArchive> {
  const db = getDatabase();
  const user = await findUser(db, userId);
  const profileRows = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.userId, user.id), profileId ? eq(profiles.id, profileId) : undefined))
    .orderBy(asc(profiles.createdAt));

  if (profileId && profileRows.length === 0) {
    throw new Error("Profile not found");
  }

  const profileIds = profileRows.map(({ id }) => id);
  const [links, contents, selectedLinks, experiences, items] = await Promise.all([
    db
      .select()
      .from(userLinks)
      .where(eq(userLinks.userId, user.id))
      .orderBy(asc(userLinks.position), asc(userLinks.createdAt)),
    db
      .select()
      .from(profileContents)
      .where(inArray(profileContents.profileId, profileIds))
      .orderBy(asc(profileContents.locale)),
    db.select().from(profileLinks).where(inArray(profileLinks.profileId, profileIds)),
    readExperiences(db, profileIds),
    readItems(db, profileIds),
  ]);

  return {
    links: links.map(({ id, label, url }) => ({ key: id, label, url })),
    ownerEmail: user.email,
    profiles: profileRows.map(({ completeness, id, primaryLocale }) => {
      const selectedIds = new Set(
        selectedLinks.filter((link) => link.profileId === id).map((link) => link.userLinkId),
      );

      return {
        completeness,
        contents: contents
          .filter((content) => content.profileId === id)
          .map(({ headline, locale, name, summary }) => ({ headline, locale, name, summary })),
        experiences: experiences
          .filter((experience) => experience.profileId === id)
          .map(({ experience }) => experience),
        items: items.filter((item) => item.profileId === id).map(({ item }) => item),
        key: id,
        linkKeys: links.filter((link) => selectedIds.has(link.id)).map((link) => link.id),
        primaryLocale,
      };
    }),
    user: {
      // A picture kept by Nia has no address of its own.
      image: z.url().safeParse(user.image).data,
      name: user.name,
      onboardingCompleted: user.onboardingCompletedAt !== null,
      phoneNumber: user.phoneNumber,
      physicalAddress: user.physicalAddress,
    },
    version: 1,
  };
}

async function readExperiences(db: Database, profileIds: string[]) {
  const rows = await db
    .select({ experience: profileExperiences, profileId: profileExperienceLinks.profileId })
    .from(profileExperienceLinks)
    .innerJoin(profileExperiences, eq(profileExperienceLinks.experienceId, profileExperiences.id))
    .where(inArray(profileExperienceLinks.profileId, profileIds))
    .orderBy(asc(profileExperienceLinks.position), asc(profileExperienceLinks.createdAt));
  const contents = await db
    .select()
    .from(profileExperienceContents)
    .where(
      inArray(
        profileExperienceContents.experienceId,
        rows.map(({ experience }) => experience.id),
      ),
    )
    .orderBy(asc(profileExperienceContents.locale));

  return rows.map(({ experience, profileId }) => ({
    experience: {
      contents: contents
        .filter(({ experienceId }) => experienceId === experience.id)
        .map(({ locale, reviewed, summary, title }) => ({ locale, reviewed, summary, title })),
      current: experience.current,
      employmentType: experience.employmentType,
      endDate: experience.endDate,
      key: experience.id,
      location: experience.location,
      locationType: experience.locationType,
      organization: experience.organization,
      skills: experience.skills,
      startDate: experience.startDate,
    },
    profileId,
  }));
}

async function readItems(db: Database, profileIds: string[]) {
  const rows = await db
    .select({ item: profileItems, profileId: profileItemLinks.profileId })
    .from(profileItemLinks)
    .innerJoin(profileItems, eq(profileItemLinks.itemId, profileItems.id))
    .where(inArray(profileItemLinks.profileId, profileIds))
    .orderBy(asc(profileItemLinks.position), asc(profileItemLinks.createdAt));
  const contents = await db
    .select()
    .from(profileItemContents)
    .where(
      inArray(
        profileItemContents.itemId,
        rows.map(({ item }) => item.id),
      ),
    )
    .orderBy(asc(profileItemContents.locale));

  return rows.map(({ item, profileId }) => ({
    item: {
      associatedWith: item.associatedWith,
      cause: item.cause,
      contents: contents
        .filter(({ itemId }) => itemId === item.id)
        .map(({ description, details, locale, subtitle, title }) => ({
          description,
          details,
          locale,
          subtitle,
          title,
        })),
      contributors: item.contributors,
      credentialId: item.credentialId,
      current: item.current,
      endDate: item.endDate,
      key: item.id,
      kind: item.kind,
      mediaUrls: item.mediaUrls,
      organization: item.organization,
      proficiency: item.proficiency,
      score: item.score,
      skills: item.skills,
      startDate: item.startDate,
      url: item.url,
    },
    profileId,
  }));
}
