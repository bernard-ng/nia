import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, eq } from "drizzle-orm";
import type { z } from "zod";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileExperienceContents,
  profileExperiences,
  profileItemContents,
  profileItems,
  userLinks,
  users,
} from "~/core/lib/db/schema";
import type {
  accountSettingsSchema,
  onboardingCareerSchema,
  saveAccountLinkSchema,
} from "~/features/workspace/domain/contracts";

import {
  currentWorkspaceUser,
  findWorkspaceUser,
  splitCommaSeparated,
} from "./repository-context.server";

export const readWorkspaceUser = createServerOnlyFn(async () => {
  const user = await currentWorkspaceUser(getDatabase());
  return workspaceUserView(user);
});

export async function readWorkspaceUserForUser(userId: string) {
  const user = await findWorkspaceUser(getDatabase(), userId);
  return workspaceUserView(user);
}

export const readAccountSettings = createServerOnlyFn(async () => {
  const user = await currentWorkspaceUser(getDatabase());
  return accountSettingsView(user);
});

export const updateAccountSettingsRecord = createServerOnlyFn(
  async (input: z.output<typeof accountSettingsSchema>) => {
    const db = getDatabase();
    const current = await currentWorkspaceUser(db);
    const [updated] = await db
      .update(users)
      .set({
        email: input.email,
        emailVerified: input.email === current.email ? current.emailVerified : false,
        name: input.name,
        phoneNumber: input.phoneNumber,
        physicalAddress: input.physicalAddress,
        updatedAt: new Date(),
      })
      .where(eq(users.id, current.id))
      .returning();
    if (!updated) throw new Error("Account could not be updated");
    return accountSettingsView(updated);
  },
);

export const readAccountLinks = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  return db
    .select({ id: userLinks.id, label: userLinks.label, url: userLinks.url })
    .from(userLinks)
    .where(eq(userLinks.userId, user.id))
    .orderBy(asc(userLinks.position), asc(userLinks.createdAt));
});

export const saveAccountLinkRecord = createServerOnlyFn(
  async (input: z.output<typeof saveAccountLinkSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    if (input.id) {
      const [updated] = await db
        .update(userLinks)
        .set({ label: input.label, updatedAt: new Date(), url: input.url })
        .where(and(eq(userLinks.id, input.id), eq(userLinks.userId, user.id)))
        .returning({ id: userLinks.id, label: userLinks.label, url: userLinks.url });
      if (!updated) throw new Error("Link not found");
      return updated;
    }

    const existing = await db
      .select({ id: userLinks.id })
      .from(userLinks)
      .where(eq(userLinks.userId, user.id))
      .orderBy(asc(userLinks.position));
    const [created] = await db
      .insert(userLinks)
      .values({ label: input.label, position: existing.length, url: input.url, userId: user.id })
      .returning({ id: userLinks.id, label: userLinks.label, url: userLinks.url });
    return created;
  },
);

export const deleteAccountLinkRecord = createServerOnlyFn(async (linkId: string) => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  const [deleted] = await db
    .delete(userLinks)
    .where(and(eq(userLinks.id, linkId), eq(userLinks.userId, user.id)))
    .returning({ id: userLinks.id });
  if (!deleted) throw new Error("Link not found");
  return deleted;
});

export const completeOnboardingCareerRecord = createServerOnlyFn(
  async (input: z.output<typeof onboardingCareerSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    if (
      !user.name.trim() ||
      !user.email.trim() ||
      !user.phoneNumber.trim() ||
      !user.physicalAddress.trim()
    ) {
      throw new Error("Complete your personal information before adding career data");
    }

    await db.transaction(async (transaction) => {
      if (input.experience) {
        const [experience] = await transaction
          .insert(profileExperiences)
          .values({
            current: input.experience.current,
            employmentType: input.experience.employmentType,
            endDate: input.experience.current ? null : input.experience.endDate,
            location: input.experience.location,
            locationType: input.experience.locationType,
            organization: input.experience.organization,
            skills: splitCommaSeparated(input.experience.skills),
            startDate: input.experience.startDate,
            userId: user.id,
          })
          .returning({ id: profileExperiences.id });
        await transaction.insert(profileExperienceContents).values([
          {
            experienceId: experience.id,
            locale: "en",
            reviewed: true,
            summary: input.experience.enSummary,
            title: input.experience.enTitle,
          },
          {
            experienceId: experience.id,
            locale: "fr",
            reviewed: Boolean(input.experience.frTitle),
            summary: input.experience.frSummary,
            title: input.experience.frTitle,
          },
        ]);
      }

      if (input.education) {
        const [education] = await transaction
          .insert(profileItems)
          .values({
            endDate: input.education.endDate,
            kind: "education",
            organization: input.education.school,
            score: input.education.grade,
            startDate: input.education.startDate,
            userId: user.id,
          })
          .returning({ id: profileItems.id });
        await transaction.insert(profileItemContents).values([
          {
            description: input.education.enDescription,
            itemId: education.id,
            locale: "en",
            subtitle: input.education.enField,
            title: input.education.enDegree,
          },
          {
            description: input.education.frDescription,
            itemId: education.id,
            locale: "fr",
            subtitle: input.education.frField,
            title: input.education.frDegree,
          },
        ]);
      }

      for (const skill of splitCommaSeparated(input.skills)) {
        const [entry] = await transaction
          .insert(profileItems)
          .values({ kind: "skill", userId: user.id })
          .returning({ id: profileItems.id });
        await transaction.insert(profileItemContents).values([
          { itemId: entry.id, locale: "en", title: skill },
          { itemId: entry.id, locale: "fr", title: skill },
        ]);
      }

      await transaction
        .update(users)
        .set({ onboardingCompletedAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, user.id));
    });
    return { completed: true };
  },
);

function workspaceUserView(user: typeof users.$inferSelect) {
  return {
    email: user.email,
    id: user.id,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
}

function accountSettingsView(user: typeof users.$inferSelect) {
  return {
    email: user.email,
    image: user.image,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
}
