import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { z } from "zod";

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
} from "./schema";

const localeSchema = z.enum(["en", "fr"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const nullableDateSchema = dateSchema.nullable().optional();
const profileItemKindSchema = z.enum([
  "education",
  "skill",
  "certification",
  "project",
  "course",
  "volunteer",
  "publication",
  "patent",
  "honor_award",
  "test_score",
  "language",
  "organization",
  "service",
  "career_break",
  "cause",
]);

const profileContentSchema = z.object({
  headline: z.string().default(""),
  locale: localeSchema,
  name: z.string().min(1),
  summary: z.string().default(""),
});

const experienceContentSchema = z.object({
  locale: localeSchema,
  reviewed: z.boolean().default(true),
  summary: z.string().nullable().default(""),
  title: z.string().min(1),
});

const itemContentSchema = z.object({
  description: z.string().default(""),
  details: z.string().default(""),
  locale: localeSchema,
  subtitle: z.string().default(""),
  title: z.string().min(1),
});

const seedSchema = z.object({
  links: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        url: z.url(),
      }),
    )
    .default([]),
  ownerEmail: z.email(),
  profiles: z.array(
    z.object({
      completeness: z.number().int().min(0).max(100).default(0),
      contents: z.array(profileContentSchema).min(1),
      experiences: z
        .array(
          z.object({
            contents: z.array(experienceContentSchema).min(1),
            current: z.boolean().default(false),
            employmentType: z.string().default(""),
            endDate: nullableDateSchema,
            key: z.string().min(1),
            location: z.string().default(""),
            locationType: z.string().default(""),
            organization: z.string().min(1),
            skills: z.array(z.string()).default([]),
            startDate: nullableDateSchema,
          }),
        )
        .default([]),
      items: z
        .array(
          z.object({
            associatedWith: z.string().default(""),
            cause: z.string().default(""),
            contents: z.array(itemContentSchema).min(1),
            contributors: z.array(z.string()).default([]),
            credentialId: z.string().default(""),
            current: z.boolean().default(false),
            endDate: nullableDateSchema,
            key: z.string().min(1),
            kind: profileItemKindSchema,
            mediaUrls: z.array(z.url()).default([]),
            organization: z.string().default(""),
            proficiency: z.string().default(""),
            score: z.string().default(""),
            skills: z.array(z.string()).default([]),
            startDate: nullableDateSchema,
            url: z.union([z.url(), z.literal("")]).default(""),
          }),
        )
        .default([]),
      key: z.string().min(1),
      linkKeys: z.array(z.string()).default([]),
      primaryLocale: localeSchema.default("en"),
    }),
  ),
  user: z
    .object({
      image: z.union([z.url(), z.literal("")]).optional(),
      name: z.string().min(1).optional(),
      onboardingCompleted: z.boolean().optional(),
      phoneNumber: z.string().optional(),
      physicalAddress: z.string().optional(),
    })
    .default({}),
  version: z.literal(1),
});

type Seed = z.infer<typeof seedSchema>;

function deterministicUuid(seed: string) {
  const bytes = createHash("sha256").update(seed).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function seedId(ownerEmail: string, kind: string, key: string) {
  return deterministicUuid(`nia-seed:${ownerEmail.toLowerCase()}:${kind}:${key}`);
}

async function readSeed(filePath: string): Promise<Seed> {
  const raw = await readFile(filePath, "utf8");
  const input = JSON.parse(raw);
  if (process.env.SEED_USER_EMAIL) input.ownerEmail = process.env.SEED_USER_EMAIL;
  return seedSchema.parse(input);
}

const seedPath = resolve(process.cwd(), process.argv[2] ?? "data/linkedin-profile.seed.json");
const seed = await readSeed(seedPath);
const sql = postgres(process.env.DATABASE_URL ?? "postgresql://nia:nia@localhost:5432/nia", {
  max: 1,
});
const db = drizzle(sql);

try {
  const [owner] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seed.ownerEmail.toLowerCase()))
    .limit(1);

  if (!owner) {
    throw new Error(
      `No account exists for ${seed.ownerEmail}. Create the account first, then run the seed again.`,
    );
  }

  await db.transaction(async (tx) => {
    const userChanges = {
      ...(seed.user.image === undefined ? {} : { image: seed.user.image || null }),
      ...(seed.user.name === undefined ? {} : { name: seed.user.name }),
      ...(seed.user.onboardingCompleted === undefined
        ? {}
        : { onboardingCompletedAt: seed.user.onboardingCompleted ? new Date() : null }),
      ...(seed.user.phoneNumber === undefined ? {} : { phoneNumber: seed.user.phoneNumber }),
      ...(seed.user.physicalAddress === undefined
        ? {}
        : { physicalAddress: seed.user.physicalAddress }),
      updatedAt: new Date(),
    };
    await tx.update(users).set(userChanges).where(eq(users.id, owner.id));

    const linkIds = new Map<string, string>();
    for (const [position, link] of seed.links.entries()) {
      const id = seedId(seed.ownerEmail, "link", link.key);
      linkIds.set(link.key, id);
      await tx
        .insert(userLinks)
        .values({ id, label: link.label, position, url: link.url, userId: owner.id })
        .onConflictDoUpdate({
          set: { label: link.label, position, updatedAt: new Date(), url: link.url },
          target: userLinks.id,
        });
    }

    for (const profileSeed of seed.profiles) {
      const profileId = seedId(seed.ownerEmail, "profile", profileSeed.key);
      await tx
        .insert(profiles)
        .values({
          completeness: profileSeed.completeness,
          id: profileId,
          primaryLocale: profileSeed.primaryLocale,
          userId: owner.id,
        })
        .onConflictDoUpdate({
          set: {
            completeness: profileSeed.completeness,
            primaryLocale: profileSeed.primaryLocale,
            updatedAt: new Date(),
          },
          target: profiles.id,
        });

      for (const content of profileSeed.contents) {
        await tx
          .insert(profileContents)
          .values({
            headline: content.headline,
            id: seedId(seed.ownerEmail, "profile-content", `${profileSeed.key}:${content.locale}`),
            locale: content.locale,
            name: content.name,
            profileId,
            summary: content.summary,
          })
          .onConflictDoUpdate({
            set: {
              headline: content.headline,
              name: content.name,
              summary: content.summary,
              updatedAt: new Date(),
            },
            target: [profileContents.profileId, profileContents.locale],
          });
      }

      for (const [position, linkKey] of profileSeed.linkKeys.entries()) {
        const userLinkId = linkIds.get(linkKey);
        if (!userLinkId)
          throw new Error(`Profile ${profileSeed.key} references unknown link ${linkKey}`);
        await tx
          .insert(profileLinks)
          .values({
            id: seedId(seed.ownerEmail, "profile-link", `${profileSeed.key}:${linkKey}`),
            profileId,
            userLinkId,
          })
          .onConflictDoNothing({ target: [profileLinks.profileId, profileLinks.userLinkId] });
        await tx.update(userLinks).set({ position }).where(eq(userLinks.id, userLinkId));
      }

      for (const [position, experience] of profileSeed.experiences.entries()) {
        const experienceId = seedId(seed.ownerEmail, "experience", experience.key);
        await tx
          .insert(profileExperiences)
          .values({
            current: experience.current,
            employmentType: experience.employmentType,
            endDate: experience.current ? null : (experience.endDate ?? null),
            id: experienceId,
            location: experience.location,
            locationType: experience.locationType,
            organization: experience.organization,
            skills: experience.skills,
            startDate: experience.startDate ?? null,
            userId: owner.id,
          })
          .onConflictDoUpdate({
            set: {
              current: experience.current,
              employmentType: experience.employmentType,
              endDate: experience.current ? null : (experience.endDate ?? null),
              location: experience.location,
              locationType: experience.locationType,
              organization: experience.organization,
              skills: experience.skills,
              startDate: experience.startDate ?? null,
              updatedAt: new Date(),
            },
            target: profileExperiences.id,
          });

        for (const content of experience.contents) {
          await tx
            .insert(profileExperienceContents)
            .values({
              experienceId,
              id: seedId(
                seed.ownerEmail,
                "experience-content",
                `${experience.key}:${content.locale}`,
              ),
              locale: content.locale,
              reviewed: content.reviewed,
              summary: content.summary,
              title: content.title,
            })
            .onConflictDoUpdate({
              set: {
                reviewed: content.reviewed,
                summary: content.summary,
                title: content.title,
                updatedAt: new Date(),
              },
              target: [profileExperienceContents.experienceId, profileExperienceContents.locale],
            });
        }

        await tx
          .insert(profileExperienceLinks)
          .values({ experienceId, position, profileId })
          .onConflictDoUpdate({
            set: { position, updatedAt: new Date() },
            target: [profileExperienceLinks.profileId, profileExperienceLinks.experienceId],
          });
      }

      for (const [position, item] of profileSeed.items.entries()) {
        const itemId = seedId(seed.ownerEmail, "item", item.key);
        await tx
          .insert(profileItems)
          .values({
            associatedWith: item.associatedWith,
            cause: item.cause,
            contributors: item.contributors,
            credentialId: item.credentialId,
            current: item.current,
            endDate: item.current ? null : (item.endDate ?? null),
            id: itemId,
            kind: item.kind,
            mediaUrls: item.mediaUrls,
            organization: item.organization,
            proficiency: item.proficiency,
            score: item.score,
            skills: item.skills,
            startDate: item.startDate ?? null,
            url: item.url,
            userId: owner.id,
          })
          .onConflictDoUpdate({
            set: {
              associatedWith: item.associatedWith,
              cause: item.cause,
              contributors: item.contributors,
              credentialId: item.credentialId,
              current: item.current,
              endDate: item.current ? null : (item.endDate ?? null),
              kind: item.kind,
              mediaUrls: item.mediaUrls,
              organization: item.organization,
              proficiency: item.proficiency,
              score: item.score,
              skills: item.skills,
              startDate: item.startDate ?? null,
              updatedAt: new Date(),
              url: item.url,
            },
            target: profileItems.id,
          });

        for (const content of item.contents) {
          await tx
            .insert(profileItemContents)
            .values({
              description: content.description,
              details: content.details,
              id: seedId(seed.ownerEmail, "item-content", `${item.key}:${content.locale}`),
              itemId,
              locale: content.locale,
              subtitle: content.subtitle,
              title: content.title,
            })
            .onConflictDoUpdate({
              set: {
                description: content.description,
                details: content.details,
                subtitle: content.subtitle,
                title: content.title,
                updatedAt: new Date(),
              },
              target: [profileItemContents.itemId, profileItemContents.locale],
            });
        }

        await tx
          .insert(profileItemLinks)
          .values({ itemId, position, profileId })
          .onConflictDoUpdate({
            set: { position, updatedAt: new Date() },
            target: [profileItemLinks.profileId, profileItemLinks.itemId],
          });
      }
    }
  });

  const totals = seed.profiles.reduce(
    (result, profile) => ({
      experiences: result.experiences + profile.experiences.length,
      items: result.items + profile.items.length,
    }),
    { experiences: 0, items: 0 },
  );
  console.info(
    `Seeded ${seed.profiles.length} profile(s), ${totals.experiences} experience(s), ${totals.items} career item(s), and ${seed.links.length} link(s) from ${seedPath}.`,
  );
} finally {
  await sql.end();
}
