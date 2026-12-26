import { eq } from "drizzle-orm";

import type { Database, Transaction } from "~/core/api/repository.server";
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
  users,
} from "~/core/lib/db/schema";

import type {
  ProfileArchive,
  ProfileArchiveExperience,
  ProfileArchiveItem,
  ProfileArchiveProfile,
} from "../profile-archive.contracts";
import {
  type ArchiveIds,
  type ArchiveOwner,
  resolveArchiveIds,
} from "./profile-archive-ids.server";

/**
 * Adds a file to an account, or updates the records it already holds. It deletes nothing. The records go to `owner`,
 * whatever address the file carries. `bun run db:seed` uses it too, so it does not depend on a request.
 */
export async function writeProfileArchive(
  db: Database,
  owner: ArchiveOwner,
  archive: ProfileArchive,
) {
  await db.transaction(async (transaction) => {
    const idOf = await resolveArchiveIds(transaction, owner, archive);

    await writeAccount(transaction, owner, archive.user);
    await writeLinks(transaction, owner, idOf, archive.links);

    for (const profile of archive.profiles) {
      await writeProfile(transaction, owner, idOf, profile);
    }
  });
}

async function writeAccount(
  transaction: Transaction,
  owner: ArchiveOwner,
  { image, name, onboardingCompleted, phoneNumber, physicalAddress }: ProfileArchive["user"],
) {
  // Drizzle leaves out the columns that are undefined.
  await transaction
    .update(users)
    .set({
      image: image === undefined ? undefined : image || null,
      name,
      onboardingCompletedAt:
        onboardingCompleted === undefined ? undefined : onboardingCompleted ? new Date() : null,
      phoneNumber,
      physicalAddress,
      updatedAt: new Date(),
    })
    .where(eq(users.id, owner.id));
}

async function writeLinks(
  transaction: Transaction,
  owner: ArchiveOwner,
  idOf: ArchiveIds,
  links: ProfileArchive["links"],
) {
  for (const [position, { key, label, url }] of links.entries()) {
    const values = { label, position, url };

    await transaction
      .insert(userLinks)
      .values({ ...values, id: idOf("link", key), userId: owner.id })
      .onConflictDoUpdate({ set: { ...values, updatedAt: new Date() }, target: userLinks.id });
  }
}

async function writeProfile(
  transaction: Transaction,
  owner: ArchiveOwner,
  idOf: ArchiveIds,
  profile: ProfileArchiveProfile,
) {
  const profileId = idOf("profile", profile.key);
  const values = { completeness: profile.completeness, primaryLocale: profile.primaryLocale };

  await transaction
    .insert(profiles)
    .values({ ...values, id: profileId, userId: owner.id })
    .onConflictDoUpdate({ set: { ...values, updatedAt: new Date() }, target: profiles.id });

  for (const { locale, ...content } of profile.contents) {
    await transaction
      .insert(profileContents)
      .values({ ...content, locale, profileId })
      .onConflictDoUpdate({
        set: { ...content, updatedAt: new Date() },
        target: [profileContents.profileId, profileContents.locale],
      });
  }

  for (const linkKey of profile.linkKeys) {
    await transaction
      .insert(profileLinks)
      .values({ profileId, userLinkId: idOf("link", linkKey) })
      .onConflictDoNothing({ target: [profileLinks.profileId, profileLinks.userLinkId] });
  }

  for (const [position, experience] of profile.experiences.entries()) {
    const experienceId = idOf("experience", experience.key);

    await writeExperience(transaction, owner, experienceId, experience);
    await transaction
      .insert(profileExperienceLinks)
      .values({ experienceId, position, profileId })
      .onConflictDoUpdate({
        set: { position, updatedAt: new Date() },
        target: [profileExperienceLinks.profileId, profileExperienceLinks.experienceId],
      });
  }

  for (const [position, item] of profile.items.entries()) {
    const itemId = idOf("item", item.key);

    await writeItem(transaction, owner, itemId, item);
    await transaction
      .insert(profileItemLinks)
      .values({ itemId, position, profileId })
      .onConflictDoUpdate({
        set: { position, updatedAt: new Date() },
        target: [profileItemLinks.profileId, profileItemLinks.itemId],
      });
  }
}

async function writeExperience(
  transaction: Transaction,
  owner: ArchiveOwner,
  experienceId: string,
  { contents, key: _key, ...experience }: ProfileArchiveExperience,
) {
  const values = { ...experience, ...datesOf(experience) };

  await transaction
    .insert(profileExperiences)
    .values({ ...values, id: experienceId, userId: owner.id })
    .onConflictDoUpdate({
      set: { ...values, updatedAt: new Date() },
      target: profileExperiences.id,
    });

  for (const { locale, ...content } of contents) {
    await transaction
      .insert(profileExperienceContents)
      .values({ ...content, experienceId, locale })
      .onConflictDoUpdate({
        set: { ...content, updatedAt: new Date() },
        target: [profileExperienceContents.experienceId, profileExperienceContents.locale],
      });
  }
}

async function writeItem(
  transaction: Transaction,
  owner: ArchiveOwner,
  itemId: string,
  { contents, key: _key, ...item }: ProfileArchiveItem,
) {
  const values = { ...item, ...datesOf(item) };

  await transaction
    .insert(profileItems)
    .values({ ...values, id: itemId, userId: owner.id })
    .onConflictDoUpdate({ set: { ...values, updatedAt: new Date() }, target: profileItems.id });

  for (const { locale, ...content } of contents) {
    await transaction
      .insert(profileItemContents)
      .values({ ...content, itemId, locale })
      .onConflictDoUpdate({
        set: { ...content, updatedAt: new Date() },
        target: [profileItemContents.itemId, profileItemContents.locale],
      });
  }
}

/** Something current has no end. */
function datesOf({
  current,
  endDate,
  startDate,
}: Pick<ProfileArchiveExperience, "current" | "endDate" | "startDate">) {
  return { endDate: current ? null : (endDate ?? null), startDate: startDate ?? null };
}
