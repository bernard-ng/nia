import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { z } from "zod";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileExperienceContents,
  profileExperienceLinks,
  profileExperiences,
  profileItemContents,
  profileItemLinks,
  profileItems,
} from "~/core/lib/db/schema";
import type {
  careerExperienceInputSchema,
  careerItemInputSchema,
} from "~/features/workspace/domain/contracts";
import type { ContentLocale } from "~/features/workspace/domain/types";

import {
  currentWorkspaceUser,
  splitCommaSeparated,
  splitNonEmptyLines,
} from "./repository-context.server";

export const readCareerLibrary = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  const experienceRows = await db
    .select()
    .from(profileExperiences)
    .where(eq(profileExperiences.userId, user.id))
    .orderBy(desc(profileExperiences.current), desc(profileExperiences.startDate));
  const experienceContentRows = experienceRows.length
    ? await db
        .select()
        .from(profileExperienceContents)
        .where(
          inArray(
            profileExperienceContents.experienceId,
            experienceRows.map((entry) => entry.id),
          ),
        )
    : [];
  const experienceLinks = experienceRows.length
    ? await db
        .select({ experienceId: profileExperienceLinks.experienceId })
        .from(profileExperienceLinks)
        .where(
          inArray(
            profileExperienceLinks.experienceId,
            experienceRows.map((entry) => entry.id),
          ),
        )
    : [];
  const itemRows = await db
    .select()
    .from(profileItems)
    .where(eq(profileItems.userId, user.id))
    .orderBy(asc(profileItems.kind), desc(profileItems.startDate));
  const itemContentRows = itemRows.length
    ? await db
        .select()
        .from(profileItemContents)
        .where(
          inArray(
            profileItemContents.itemId,
            itemRows.map((entry) => entry.id),
          ),
        )
    : [];
  const itemLinks = itemRows.length
    ? await db
        .select({ itemId: profileItemLinks.itemId })
        .from(profileItemLinks)
        .where(
          inArray(
            profileItemLinks.itemId,
            itemRows.map((entry) => entry.id),
          ),
        )
    : [];

  return {
    experiences: experienceRows.map((experience) => {
      const localized = experienceContentRows.filter(
        (content) => content.experienceId === experience.id,
      );
      const content = (locale: ContentLocale) => {
        const value = localized.find((entry) => entry.locale === locale);
        return { summary: value?.summary ?? "", title: value?.title ?? "" };
      };
      return {
        current: experience.current,
        employmentType: experience.employmentType,
        en: content("en"),
        endDate: experience.endDate ?? "",
        fr: content("fr"),
        id: experience.id,
        linkedProfileCount: experienceLinks.filter((link) => link.experienceId === experience.id)
          .length,
        location: experience.location,
        locationType: experience.locationType,
        organization: experience.organization,
        skills: experience.skills,
        startDate: experience.startDate ?? "",
      };
    }),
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
        linkedProfileCount: itemLinks.filter((link) => link.itemId === item.id).length,
        mediaUrls: item.mediaUrls,
        organization: item.organization,
        proficiency: item.proficiency,
        score: item.score,
        skills: item.skills,
        startDate: item.startDate ?? "",
        url: item.url,
      };
    }),
  };
});

export const createCareerItemRecord = createServerOnlyFn(
  async (input: z.output<typeof careerItemInputSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    return db.transaction(async (transaction) => {
      const [item] = await transaction
        .insert(profileItems)
        .values({
          associatedWith: input.associatedWith,
          cause: input.cause,
          contributors: splitCommaSeparated(input.contributors),
          credentialId: input.credentialId,
          current: input.current,
          endDate: input.current ? null : input.endDate,
          kind: input.kind,
          mediaUrls: splitNonEmptyLines(input.mediaUrls),
          organization: input.organization,
          proficiency: input.proficiency,
          score: input.score,
          skills: splitCommaSeparated(input.skills),
          startDate: input.startDate,
          url: input.url,
          userId: user.id,
        })
        .returning({ id: profileItems.id });
      await transaction.insert(profileItemContents).values(itemContentValues(item.id, input));
      return item;
    });
  },
);

export const createCareerExperienceRecord = createServerOnlyFn(
  async (input: z.output<typeof careerExperienceInputSchema>) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    return db.transaction(async (transaction) => {
      const [experience] = await transaction
        .insert(profileExperiences)
        .values({
          current: input.current,
          employmentType: input.employmentType,
          endDate: input.current ? null : input.endDate,
          location: input.location,
          locationType: input.locationType,
          organization: input.organization,
          skills: splitCommaSeparated(input.skills),
          startDate: input.startDate,
          userId: user.id,
        })
        .returning({ id: profileExperiences.id });
      await transaction
        .insert(profileExperienceContents)
        .values(experienceContentValues(experience.id, input));
      return experience;
    });
  },
);

export const updateCareerItemRecord = createServerOnlyFn(
  async (input: z.output<typeof careerItemInputSchema> & { id: string }) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    return db.transaction(async (transaction) => {
      const [item] = await transaction
        .update(profileItems)
        .set({
          associatedWith: input.associatedWith,
          cause: input.cause,
          contributors: splitCommaSeparated(input.contributors),
          credentialId: input.credentialId,
          current: input.current,
          endDate: input.current ? null : input.endDate,
          kind: input.kind,
          mediaUrls: splitNonEmptyLines(input.mediaUrls),
          organization: input.organization,
          proficiency: input.proficiency,
          score: input.score,
          skills: splitCommaSeparated(input.skills),
          startDate: input.startDate,
          updatedAt: new Date(),
          url: input.url,
        })
        .where(and(eq(profileItems.id, input.id), eq(profileItems.userId, user.id)))
        .returning({ id: profileItems.id });
      if (!item) throw new Error("Career entry not found");
      await transaction.delete(profileItemContents).where(eq(profileItemContents.itemId, item.id));
      await transaction.insert(profileItemContents).values(itemContentValues(item.id, input));
      return item;
    });
  },
);

export const updateCareerExperienceRecord = createServerOnlyFn(
  async (input: z.output<typeof careerExperienceInputSchema> & { id: string }) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    return db.transaction(async (transaction) => {
      const [experience] = await transaction
        .update(profileExperiences)
        .set({
          current: input.current,
          employmentType: input.employmentType,
          endDate: input.current ? null : input.endDate,
          location: input.location,
          locationType: input.locationType,
          organization: input.organization,
          skills: splitCommaSeparated(input.skills),
          startDate: input.startDate,
          updatedAt: new Date(),
        })
        .where(and(eq(profileExperiences.id, input.id), eq(profileExperiences.userId, user.id)))
        .returning({ id: profileExperiences.id });
      if (!experience) throw new Error("Experience not found");
      await transaction
        .delete(profileExperienceContents)
        .where(eq(profileExperienceContents.experienceId, experience.id));
      await transaction
        .insert(profileExperienceContents)
        .values(experienceContentValues(experience.id, input));
      return experience;
    });
  },
);

export const deleteCareerItemRecord = createServerOnlyFn(async (itemId: string) => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  const [deleted] = await db
    .delete(profileItems)
    .where(and(eq(profileItems.id, itemId), eq(profileItems.userId, user.id)))
    .returning({ id: profileItems.id });
  if (!deleted) throw new Error("Career entry not found");
  return deleted;
});

export const deleteCareerExperienceRecord = createServerOnlyFn(async (experienceId: string) => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
  const [deleted] = await db
    .delete(profileExperiences)
    .where(and(eq(profileExperiences.id, experienceId), eq(profileExperiences.userId, user.id)))
    .returning({ id: profileExperiences.id });
  if (!deleted) throw new Error("Experience not found");
  return deleted;
});

function itemContentValues(itemId: string, input: z.output<typeof careerItemInputSchema>) {
  return [
    {
      description: input.enDescription,
      details: input.enDetails,
      itemId,
      locale: "en" as const,
      subtitle: input.enSubtitle,
      title: input.enTitle,
    },
    {
      description: input.frDescription,
      details: input.frDetails,
      itemId,
      locale: "fr" as const,
      subtitle: input.frSubtitle,
      title: input.frTitle,
    },
  ];
}

function experienceContentValues(
  experienceId: string,
  input: z.output<typeof careerExperienceInputSchema>,
) {
  return [
    {
      experienceId,
      locale: "en" as const,
      reviewed: true,
      summary: input.enSummary,
      title: input.enTitle,
    },
    {
      experienceId,
      locale: "fr" as const,
      reviewed: Boolean(input.frTitle),
      summary: input.frSummary,
      title: input.frTitle,
    },
  ];
}
