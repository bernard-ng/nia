import { createServerOnlyFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import type { z } from "zod";

import { currentUser, splitCommaSeparated } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import {
  profileExperienceContents,
  profileExperiences,
  profileItemContents,
  profileItems,
  users,
} from "~/core/lib/db/schema";

import type { onboardingCareerSchema } from "./onboarding.contracts";

export const completeOnboardingRecord = createServerOnlyFn(
  async (input: z.output<typeof onboardingCareerSchema>) => {
    const db = getDatabase();
    const user = await currentUser(db);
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
