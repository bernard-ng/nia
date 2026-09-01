import { createServerOnlyFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import type { z } from "zod";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileExperienceLinks,
  profileExperiences,
  profileItemLinks,
  profileItems,
  profiles,
} from "~/core/lib/db/schema";
import type {
  profileExperienceLinkSchema,
  profileItemLinkSchema,
} from "~/features/workspace/domain/contracts";

import { readProfileDetail } from "./profile-read.repository.server";
import { currentWorkspaceUser } from "./repository-context.server";

export const deleteProfileItemRecord = createServerOnlyFn(
  async (input: z.output<typeof profileItemLinkSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    await db.transaction(async (transaction) => {
      await assertOwnedProfile(transaction, user.id, input.profileId);
      await transaction
        .delete(profileItemLinks)
        .where(
          and(
            eq(profileItemLinks.itemId, input.itemId),
            eq(profileItemLinks.profileId, input.profileId),
          ),
        );
      await transaction
        .update(profiles)
        .set({ updatedAt: new Date() })
        .where(eq(profiles.id, input.profileId));
    });
    return readProfileDetail(db, user, input.profileId);
  },
);

export const linkProfileItemRecord = createServerOnlyFn(
  async (input: z.output<typeof profileItemLinkSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    await db.transaction(async (transaction) => {
      await assertOwnedProfile(transaction, user.id, input.profileId);
      const [item] = await transaction
        .select({ id: profileItems.id })
        .from(profileItems)
        .where(and(eq(profileItems.id, input.itemId), eq(profileItems.userId, user.id)))
        .limit(1);
      if (!item) throw new Error("Reusable entry not found");
      const siblings = await transaction
        .select({ id: profileItemLinks.itemId })
        .from(profileItemLinks)
        .where(eq(profileItemLinks.profileId, input.profileId));
      await transaction
        .insert(profileItemLinks)
        .values({ itemId: input.itemId, position: siblings.length, profileId: input.profileId })
        .onConflictDoNothing();
      await transaction
        .update(profiles)
        .set({ updatedAt: new Date() })
        .where(eq(profiles.id, input.profileId));
    });
    return readProfileDetail(db, user, input.profileId);
  },
);

export const deleteProfileExperience = createServerOnlyFn(
  async (input: z.output<typeof profileExperienceLinkSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    await db.transaction(async (transaction) => {
      await assertOwnedProfile(transaction, user.id, input.profileId);
      await transaction
        .delete(profileExperienceLinks)
        .where(
          and(
            eq(profileExperienceLinks.experienceId, input.experienceId),
            eq(profileExperienceLinks.profileId, input.profileId),
          ),
        );
      await transaction
        .update(profiles)
        .set({ updatedAt: new Date() })
        .where(eq(profiles.id, input.profileId));
    });
    return readProfileDetail(db, user, input.profileId);
  },
);

export const linkProfileExperience = createServerOnlyFn(
  async (input: z.output<typeof profileExperienceLinkSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    await db.transaction(async (transaction) => {
      await assertOwnedProfile(transaction, user.id, input.profileId);
      const [experience] = await transaction
        .select({ id: profileExperiences.id })
        .from(profileExperiences)
        .where(
          and(
            eq(profileExperiences.id, input.experienceId),
            eq(profileExperiences.userId, user.id),
          ),
        )
        .limit(1);
      if (!experience) throw new Error("Reusable experience not found");
      const siblings = await transaction
        .select({ id: profileExperienceLinks.experienceId })
        .from(profileExperienceLinks)
        .where(eq(profileExperienceLinks.profileId, input.profileId));
      await transaction
        .insert(profileExperienceLinks)
        .values({
          experienceId: input.experienceId,
          position: siblings.length,
          profileId: input.profileId,
        })
        .onConflictDoNothing();
      await transaction
        .update(profiles)
        .set({ updatedAt: new Date() })
        .where(eq(profiles.id, input.profileId));
    });
    return readProfileDetail(db, user, input.profileId);
  },
);

async function assertOwnedProfile(
  transaction: Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0],
  userId: string,
  profileId: string,
) {
  const [profile] = await transaction
    .select({ id: profiles.id })
    .from(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.userId, userId)))
    .limit(1);
  if (!profile) throw new Error("Profile not found");
  return profile;
}
