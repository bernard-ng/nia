import { createHash } from "node:crypto";

import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, desc, eq, inArray, isNull, lt } from "drizzle-orm";

import { requireAuthenticatedUser } from "~/core/auth/auth.functions";
import { getDatabase } from "~/core/lib/db/client.server";
import {
  applicationRequirements,
  applicationStatusHistory,
  applications,
  artifactVersions,
  artifacts,
  evidenceDocuments,
  evidenceFileVersions,
  evidenceRenditions,
  opportunities,
  profileContents,
  profileExperienceContents,
  profileExperienceLinks,
  profileExperiences,
  profileItemContents,
  profileItemLinks,
  profileItems,
  profileLinks,
  profiles,
  storedFiles,
  userLinks,
  users,
  workspaceActivities,
} from "~/core/lib/db/schema";

import type {
  ActivityItem,
  ApplicationPriority,
  ApplicationStatus,
  ApplicationSummary,
  ContentLocale,
  DocumentRendition,
  DocumentSummary,
  OpportunityStatus,
  OpportunitySummary,
  ProfileItemKind,
  ProfileSummary,
} from "../domain/types";

type Database = ReturnType<typeof getDatabase>;
type AuthenticatedUser = typeof users.$inferSelect;

async function workspaceUserById(db: Database, userId: string): Promise<AuthenticatedUser> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new Error("Authenticated user not found");
  return user;
}

async function workspaceUser(db: Database): Promise<AuthenticatedUser> {
  const authenticated = await requireAuthenticatedUser();
  return workspaceUserById(db, authenticated.id);
}

function dateOnly(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null;
}

function splitList(value: string) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function splitLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function opportunitySummary(row: typeof opportunities.$inferSelect): OpportunitySummary {
  return {
    deadline: dateOnly(row.deadline) ?? "",
    description: row.description,
    id: row.id,
    location: row.location,
    organization: row.organization,
    sourceLocale: row.sourceLocale,
    status: row.status,
    title: row.title,
    type: row.type,
  };
}

async function applicationSummaries(db: Database, userId: string): Promise<ApplicationSummary[]> {
  const rows = await db
    .select({
      application: applications,
      opportunity: opportunities,
      profile: profiles,
      profileContent: profileContents,
    })
    .from(applications)
    .innerJoin(opportunities, eq(applications.opportunityId, opportunities.id))
    .leftJoin(profiles, eq(applications.profileId, profiles.id))
    .leftJoin(
      profileContents,
      and(
        eq(profileContents.profileId, profiles.id),
        eq(profileContents.locale, profiles.primaryLocale),
      ),
    )
    .where(eq(applications.userId, userId))
    .orderBy(desc(applications.updatedAt));

  const ids = rows.map(({ application }) => application.id);
  const requirementRows = ids.length
    ? await db
        .select({
          applicationId: applicationRequirements.applicationId,
          completed: applicationRequirements.completed,
        })
        .from(applicationRequirements)
        .where(inArray(applicationRequirements.applicationId, ids))
    : [];
  const requirementStats = new Map<string, { completed: number; total: number }>();
  for (const requirement of requirementRows) {
    const current = requirementStats.get(requirement.applicationId) ?? { completed: 0, total: 0 };
    current.total += 1;
    if (requirement.completed) current.completed += 1;
    requirementStats.set(requirement.applicationId, current);
  }

  return rows.map(({ application, opportunity, profile, profileContent: localizedProfile }) => {
    const stats = requirementStats.get(application.id) ?? { completed: 0, total: 0 };
    return {
      accent: application.accent,
      completedRequirements: stats.completed,
      deadline: dateOnly(opportunity.deadline),
      id: application.id,
      locale: application.locale,
      nextAction: application.nextAction,
      opportunityId: opportunity.id,
      organization: opportunity.organization,
      priority: application.priority,
      profileId: profile?.id ?? null,
      profileName: localizedProfile?.name ?? null,
      requirementCount: stats.total,
      status: application.status,
      title: opportunity.title,
      type: opportunity.type,
    };
  });
}

export const readWorkspaceUser = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  return {
    email: user.email,
    id: user.id,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
});

export async function readWorkspaceUserForUser(userId: string) {
  const user = await workspaceUserById(getDatabase(), userId);
  return {
    email: user.email,
    id: user.id,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
}

export const readAccountSettings = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  return {
    email: user.email,
    image: user.image,
    name: user.name,
    phoneNumber: user.phoneNumber,
    physicalAddress: user.physicalAddress,
  };
});

export const updateAccountSettingsRecord = createServerOnlyFn(
  async (input: { email: string; name: string; phoneNumber: string; physicalAddress: string }) => {
    const db = getDatabase();
    const current = await workspaceUser(db);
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
    return {
      email: updated.email,
      image: updated.image,
      name: updated.name,
      phoneNumber: updated.phoneNumber,
      physicalAddress: updated.physicalAddress,
    };
  },
);

export const readAccountLinks = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  return db
    .select({ id: userLinks.id, label: userLinks.label, url: userLinks.url })
    .from(userLinks)
    .where(eq(userLinks.userId, user.id))
    .orderBy(asc(userLinks.position), asc(userLinks.createdAt));
});

export const saveAccountLinkRecord = createServerOnlyFn(
  async (input: { id?: string; label: string; url: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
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
  const user = await workspaceUser(db);
  const [deleted] = await db
    .delete(userLinks)
    .where(and(eq(userLinks.id, linkId), eq(userLinks.userId, user.id)))
    .returning({ id: userLinks.id });
  if (!deleted) throw new Error("Link not found");
  return deleted;
});

export const completeOnboardingCareerRecord = createServerOnlyFn(
  async (input: {
    education: {
      endDate: string | null;
      enDegree: string;
      enDescription: string;
      enField: string;
      frDegree: string;
      frDescription: string;
      frField: string;
      grade: string;
      school: string;
      startDate: string | null;
    } | null;
    experience: {
      current: boolean;
      employmentType: string;
      endDate: string | null;
      enSummary: string;
      enTitle: string;
      frSummary: string;
      frTitle: string;
      location: string;
      locationType: string;
      organization: string;
      skills: string;
      startDate: string | null;
    } | null;
    skills: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    if (
      !user.name.trim() ||
      !user.email.trim() ||
      !user.phoneNumber.trim() ||
      !user.physicalAddress.trim()
    ) {
      throw new Error("Complete your personal information before adding career data");
    }
    await db.transaction(async (tx) => {
      if (input.experience) {
        const [experience] = await tx
          .insert(profileExperiences)
          .values({
            current: input.experience.current,
            employmentType: input.experience.employmentType,
            endDate: input.experience.current ? null : input.experience.endDate,
            location: input.experience.location,
            locationType: input.experience.locationType,
            organization: input.experience.organization,
            skills: splitList(input.experience.skills),
            startDate: input.experience.startDate,
            userId: user.id,
          })
          .returning({ id: profileExperiences.id });
        await tx.insert(profileExperienceContents).values([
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
        const [education] = await tx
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
        await tx.insert(profileItemContents).values([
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
      for (const skill of splitList(input.skills)) {
        const [entry] = await tx
          .insert(profileItems)
          .values({ kind: "skill", userId: user.id })
          .returning({ id: profileItems.id });
        await tx.insert(profileItemContents).values([
          { itemId: entry.id, locale: "en", title: skill },
          { itemId: entry.id, locale: "fr", title: skill },
        ]);
      }
      await tx
        .update(users)
        .set({ onboardingCompletedAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, user.id));
    });
    return { completed: true };
  },
);

export async function readApplicationsForUser(userId: string) {
  const db = getDatabase();
  await workspaceUserById(db, userId);
  return applicationSummaries(db, userId);
}

export async function readApplicationDetailForUser(userId: string, id: string) {
  const db = getDatabase();
  await workspaceUserById(db, userId);
  const summaries = await applicationSummaries(db, userId);
  const summary = summaries.find((item) => item.id === id);
  if (!summary) return null;

  const [application] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, userId)))
    .limit(1);
  if (!application) return null;

  const requirements = await db
    .select()
    .from(applicationRequirements)
    .where(eq(applicationRequirements.applicationId, id))
    .orderBy(asc(applicationRequirements.position), asc(applicationRequirements.createdAt));
  const history = await db
    .select()
    .from(applicationStatusHistory)
    .where(eq(applicationStatusHistory.applicationId, id))
    .orderBy(asc(applicationStatusHistory.changedAt));
  const [opportunity] = await db
    .select({ createdAt: opportunities.createdAt })
    .from(opportunities)
    .where(eq(opportunities.id, summary.opportunityId))
    .limit(1);

  const timeline = [
    opportunity && {
      date: formatTimelineDate(opportunity.createdAt),
      detail: "Source details and deadline saved",
      id: `opportunity-${summary.opportunityId}`,
      title: "Opportunity recorded",
    },
    {
      date: formatTimelineDate(application.createdAt),
      detail: `Application language set to ${application.locale === "en" ? "English" : "French"}`,
      id: `application-${id}`,
      title: "Application created",
    },
    ...history.map((event) => ({
      date: formatTimelineDate(event.changedAt),
      detail: event.fromStatus ? `Previously ${statusLabel(event.fromStatus)}` : "Initial status",
      id: event.id,
      title: `Status changed to ${statusLabel(event.toStatus)}`,
    })),
  ].filter(Boolean) as Array<{ id: string; title: string; detail: string; date: string }>;

  return {
    ...summary,
    notes: application.notes,
    requirements: requirements.map((requirement) => ({
      complete: requirement.completed,
      detail: requirement.description ?? "",
      id: requirement.id,
      title: requirement.title,
      warning: requirement.warning ?? undefined,
    })),
    timeline,
  };
}

export const readApplications = createServerOnlyFn(async () => {
  const user = await workspaceUser(getDatabase());
  return readApplicationsForUser(user.id);
});

export const readApplicationDetail = createServerOnlyFn(async (id: string) => {
  const user = await workspaceUser(getDatabase());
  return readApplicationDetailForUser(user.id, id);
});

export const readActivity = createServerOnlyFn(async (): Promise<ActivityItem[]> => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const rows = await db
    .select()
    .from(workspaceActivities)
    .where(eq(workspaceActivities.userId, user.id))
    .orderBy(desc(workspaceActivities.occurredAt))
    .limit(5);
  return rows.map((row) => ({
    detail: row.detail,
    id: row.id,
    timestamp: formatActivityDate(row.occurredAt),
    title: row.title,
    tone: activityTone(row.tone),
  }));
});

export async function closeExpiredOpportunitiesForUser(
  userId: string,
  today = new Date().toISOString().slice(0, 10),
) {
  const db = getDatabase();
  await workspaceUserById(db, userId);
  const closed = await db
    .update(opportunities)
    .set({ status: "closed", updatedAt: new Date() })
    .where(
      and(
        eq(opportunities.userId, userId),
        eq(opportunities.status, "open"),
        lt(opportunities.deadline, new Date(`${today}T00:00:00.000Z`)),
      ),
    )
    .returning({ id: opportunities.id });
  return closed.length;
}

export const closeExpiredOpportunities = createServerOnlyFn(
  async (today = new Date().toISOString().slice(0, 10)) => {
    const user = await workspaceUser(getDatabase());
    return closeExpiredOpportunitiesForUser(user.id, today);
  },
);

export async function readOpportunitiesForUser(userId: string) {
  const db = getDatabase();
  await workspaceUserById(db, userId);
  const rows = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.userId, userId))
    .orderBy(desc(opportunities.createdAt));
  return rows.map(opportunitySummary);
}

export const readOpportunities = createServerOnlyFn(async () => {
  await closeExpiredOpportunities();
  const user = await workspaceUser(getDatabase());
  return readOpportunitiesForUser(user.id);
});

export const readOpenOpportunities = createServerOnlyFn(async () => {
  await closeExpiredOpportunities();
  const db = getDatabase();
  const user = await workspaceUser(db);
  const rows = await db
    .select({ opportunity: opportunities })
    .from(opportunities)
    .leftJoin(applications, eq(applications.opportunityId, opportunities.id))
    .where(
      and(
        eq(opportunities.userId, user.id),
        eq(opportunities.status, "open"),
        isNull(applications.id),
      ),
    )
    .orderBy(asc(opportunities.deadline));
  return rows.map(({ opportunity }) => opportunitySummary(opportunity));
});

export async function appendOpportunityForUser(
  userId: string,
  input: Omit<OpportunitySummary, "id">,
) {
  const db = getDatabase();
  const user = await workspaceUserById(db, userId);
  const [created] = await db
    .insert(opportunities)
    .values({
      deadline: new Date(`${input.deadline}T12:00:00.000Z`),
      description: input.description,
      location: input.location,
      organization: input.organization,
      sourceLocale: input.sourceLocale,
      status: input.status,
      title: input.title,
      type: input.type,
      userId: user.id,
    })
    .returning();
  await recordActivity(
    db,
    user.id,
    "Opportunity added",
    `${created.organization} · ${created.title}`,
    "blue",
  );
  return opportunitySummary(created);
}

export const appendOpportunity = createServerOnlyFn(
  async (input: Omit<OpportunitySummary, "id">) => {
    const user = await workspaceUser(getDatabase());
    return appendOpportunityForUser(user.id, input);
  },
);

export const updateOpportunityStatus = createServerOnlyFn(
  async (input: { id: string; status: OpportunityStatus }) => {
    await closeExpiredOpportunities();
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [current] = await db
      .select()
      .from(opportunities)
      .where(and(eq(opportunities.id, input.id), eq(opportunities.userId, user.id)))
      .limit(1);
    if (!current) throw new Error("Opportunity not found");
    if (input.status === "open" && current.deadline && current.deadline < new Date())
      throw new Error("Expired opportunities cannot be reopened");
    const [updated] = await db
      .update(opportunities)
      .set({ status: input.status, updatedAt: new Date() })
      .where(eq(opportunities.id, current.id))
      .returning();
    await recordActivity(
      db,
      user.id,
      `Opportunity ${input.status}`,
      `${updated.organization} · ${updated.title}`,
      input.status === "open" ? "green" : "amber",
    );
    return opportunitySummary(updated);
  },
);

export const updateOpportunityRecord = createServerOnlyFn(
  async (input: {
    id: string;
    title: string;
    organization: string;
    type: typeof opportunities.$inferInsert.type;
    sourceLocale: ContentLocale;
    deadline: string;
    location: string;
    description: string;
    status: OpportunityStatus;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [updated] = await db
      .update(opportunities)
      .set({
        deadline: new Date(`${input.deadline}T12:00:00.000Z`),
        description: input.description,
        location: input.location,
        organization: input.organization,
        sourceLocale: input.sourceLocale,
        status: input.status,
        title: input.title,
        type: input.type,
        updatedAt: new Date(),
      })
      .where(and(eq(opportunities.id, input.id), eq(opportunities.userId, user.id)))
      .returning();
    if (!updated) throw new Error("Opportunity not found");
    await recordActivity(
      db,
      user.id,
      "Opportunity updated",
      `${updated.organization} · ${updated.title}`,
      "green",
    );
    return opportunitySummary(updated);
  },
);

export const deleteOpportunityRecord = createServerOnlyFn(async (id: string) => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const [deleted] = await db
    .delete(opportunities)
    .where(and(eq(opportunities.id, id), eq(opportunities.userId, user.id)))
    .returning({ id: opportunities.id, title: opportunities.title });
  if (!deleted) throw new Error("Opportunity not found or still linked to an application");
  await recordActivity(db, user.id, "Opportunity deleted", deleted.title, "amber");
  return deleted;
});

export async function appendApplicationFromOpportunityForUser(
  userId: string,
  input: {
    opportunityId: string;
    profileId: string;
    locale: ContentLocale;
    priority: ApplicationPriority;
  },
) {
  await closeExpiredOpportunitiesForUser(userId);
  const db = getDatabase();
  const user = await workspaceUserById(db, userId);
  const [opportunity] = await db
    .select()
    .from(opportunities)
    .where(and(eq(opportunities.id, input.opportunityId), eq(opportunities.userId, user.id)))
    .limit(1);
  if (!opportunity) throw new Error("Opportunity not found");
  if (opportunity.status !== "open")
    throw new Error("Only open opportunities can become applications");
  const [linked] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(eq(applications.opportunityId, opportunity.id))
    .limit(1);
  if (linked) throw new Error("An application already exists for this opportunity");
  const [profile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
    .limit(1);
  if (!profile) throw new Error("Profile not found");

  const [created] = await db
    .insert(applications)
    .values({
      accent: "#5e6ad2",
      locale: input.locale,
      nextAction: "Complete application details",
      notes: "",
      opportunityId: opportunity.id,
      priority: input.priority,
      profileId: profile.id,
      status: "preparing",
      userId: user.id,
    })
    .returning();
  await db.insert(applicationRequirements).values(defaultRequirements(created.id));
  await db
    .insert(applicationStatusHistory)
    .values({ applicationId: created.id, toStatus: "preparing" });
  await recordActivity(
    db,
    user.id,
    "Application created",
    `${opportunity.organization} · ${opportunity.title}`,
    "violet",
  );
  const summaries = await applicationSummaries(db, user.id);
  const summary = summaries.find((item) => item.id === created.id);
  if (!summary) throw new Error("Application could not be reloaded");
  return summary;
}

export const appendApplicationFromOpportunity = createServerOnlyFn(
  async (input: {
    opportunityId: string;
    profileId: string;
    locale: ContentLocale;
    priority: ApplicationPriority;
  }) => {
    const user = await workspaceUser(getDatabase());
    return appendApplicationFromOpportunityForUser(user.id, input);
  },
);

export const updateApplicationRecord = createServerOnlyFn(
  async (input: {
    id: string;
    profileId: string;
    status: ApplicationStatus;
    priority: ApplicationPriority;
    locale: ContentLocale;
    nextAction: string;
    notes: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");
    const [current] = await db
      .select()
      .from(applications)
      .where(and(eq(applications.id, input.id), eq(applications.userId, user.id)))
      .limit(1);
    if (!current) throw new Error("Application not found");
    await db
      .update(applications)
      .set({
        locale: input.locale,
        nextAction: input.nextAction,
        notes: input.notes,
        priority: input.priority,
        profileId: profile.id,
        status: input.status,
        submittedAt:
          input.status === "submitted" && !current.submittedAt ? new Date() : current.submittedAt,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, current.id));
    if (current.status !== input.status)
      await db
        .insert(applicationStatusHistory)
        .values({ applicationId: current.id, fromStatus: current.status, toStatus: input.status });
    await recordActivity(db, user.id, "Application updated", input.nextAction, "green");
    return readApplicationDetail(input.id);
  },
);

export async function setApplicationStatusRecordForUser(
  userId: string,
  input: { id: string; status: ApplicationStatus },
) {
  const db = getDatabase();
  const user = await workspaceUserById(db, userId);
  const [current] = await db
    .select()
    .from(applications)
    .where(and(eq(applications.id, input.id), eq(applications.userId, user.id)))
    .limit(1);
  if (!current) throw new Error("Application not found");
  if (current.status === input.status) return current;

  const [updated] = await db
    .update(applications)
    .set({
      status: input.status,
      submittedAt:
        input.status === "submitted" && !current.submittedAt ? new Date() : current.submittedAt,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, current.id))
    .returning();
  await db
    .insert(applicationStatusHistory)
    .values({ applicationId: current.id, fromStatus: current.status, toStatus: input.status });
  await recordActivity(
    db,
    user.id,
    "Application status changed",
    statusLabel(input.status),
    "green",
  );
  return updated;
}

export const setApplicationStatusRecord = createServerOnlyFn(
  async (input: { id: string; status: ApplicationStatus }) => {
    const user = await workspaceUser(getDatabase());
    return setApplicationStatusRecordForUser(user.id, input);
  },
);

export const deleteApplicationRecord = createServerOnlyFn(async (id: string) => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const [deleted] = await db
    .delete(applications)
    .where(and(eq(applications.id, id), eq(applications.userId, user.id)))
    .returning({ id: applications.id });
  if (!deleted) throw new Error("Application not found");
  return deleted;
});

export async function setRequirementCompletedRecordForUser(
  userId: string,
  input: { applicationId: string; requirementId: string; completed: boolean },
) {
  const db = getDatabase();
  const user = await workspaceUserById(db, userId);
  const [application] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.id, input.applicationId), eq(applications.userId, user.id)))
    .limit(1);
  if (!application) throw new Error("Application not found");
  const [updated] = await db
    .update(applicationRequirements)
    .set({ completed: input.completed, updatedAt: new Date() })
    .where(
      and(
        eq(applicationRequirements.id, input.requirementId),
        eq(applicationRequirements.applicationId, input.applicationId),
      ),
    )
    .returning();
  if (!updated) throw new Error("Requirement not found");
  return updated;
}

export const setRequirementCompletedRecord = createServerOnlyFn(
  async (input: { applicationId: string; requirementId: string; completed: boolean }) => {
    const user = await workspaceUser(getDatabase());
    return setRequirementCompletedRecordForUser(user.id, input);
  },
);

export const createRequirementRecord = createServerOnlyFn(
  async (input: { applicationId: string; title: string; description: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [application] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(and(eq(applications.id, input.applicationId), eq(applications.userId, user.id)))
      .limit(1);
    if (!application) throw new Error("Application not found");
    const existing = await db
      .select({ position: applicationRequirements.position })
      .from(applicationRequirements)
      .where(eq(applicationRequirements.applicationId, input.applicationId))
      .orderBy(desc(applicationRequirements.position))
      .limit(1);
    const [created] = await db
      .insert(applicationRequirements)
      .values({
        applicationId: input.applicationId,
        description: input.description,
        position: (existing[0]?.position ?? -1) + 1,
        title: input.title,
      })
      .returning();
    return created;
  },
);

export const deleteRequirementRecord = createServerOnlyFn(
  async (input: { applicationId: string; requirementId: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [application] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(and(eq(applications.id, input.applicationId), eq(applications.userId, user.id)))
      .limit(1);
    if (!application) throw new Error("Application not found");
    const [deleted] = await db
      .delete(applicationRequirements)
      .where(
        and(
          eq(applicationRequirements.id, input.requirementId),
          eq(applicationRequirements.applicationId, input.applicationId),
        ),
      )
      .returning({ id: applicationRequirements.id });
    if (!deleted) throw new Error("Requirement not found");
    return deleted;
  },
);

export async function readDocumentsForUser(userId: string): Promise<DocumentSummary[]> {
  const db = getDatabase();
  await workspaceUserById(db, userId);
  const evidence = await db
    .select({
      document: evidenceDocuments,
      file: storedFiles,
      rendition: evidenceRenditions,
      version: evidenceFileVersions,
    })
    .from(evidenceDocuments)
    .innerJoin(evidenceRenditions, eq(evidenceRenditions.documentId, evidenceDocuments.id))
    .innerJoin(evidenceFileVersions, eq(evidenceFileVersions.renditionId, evidenceRenditions.id))
    .innerJoin(storedFiles, eq(storedFiles.id, evidenceFileVersions.fileId))
    .where(eq(evidenceDocuments.userId, userId))
    .orderBy(desc(evidenceFileVersions.version));
  const artifactRows = await db
    .select({ artifact: artifacts, file: storedFiles, version: artifactVersions })
    .from(artifacts)
    .innerJoin(artifactVersions, eq(artifactVersions.artifactId, artifacts.id))
    .innerJoin(storedFiles, eq(storedFiles.id, artifactVersions.fileId))
    .where(eq(artifacts.userId, userId))
    .orderBy(desc(artifactVersions.version));

  const records = new Map<string, DocumentSummary>();
  for (const row of evidence) {
    if (records.has(row.rendition.id)) continue;
    records.set(row.rendition.id, {
      byteSize: row.file.byteSize,
      category: "Evidence",
      certified: row.rendition.certified,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
      id: row.rendition.id,
      language: row.rendition.locale.toUpperCase() as "EN" | "FR",
      name: row.document.name,
      rendition: row.rendition.kind === "original" ? "Original" : "Certified translation",
      updatedAt: dateOnly(row.file.createdAt) ?? "",
      version: `v${row.version.version}`,
    });
  }
  for (const row of artifactRows) {
    if (records.has(row.artifact.id)) continue;
    records.set(row.artifact.id, {
      byteSize: row.file.byteSize,
      category: "Artifact",
      certified: false,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
      id: row.artifact.id,
      language: row.artifact.locale.toUpperCase() as "EN" | "FR",
      name: row.artifact.name,
      rendition: artifactRendition(row.artifact.type),
      updatedAt: dateOnly(row.version.createdAt) ?? "",
      version: `v${row.version.version}`,
    });
  }
  return [...records.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const readDocuments = createServerOnlyFn(async (): Promise<DocumentSummary[]> => {
  const user = await workspaceUser(getDatabase());
  return readDocumentsForUser(user.id);
});

export const readDocumentFile = createServerOnlyFn(
  async (input: { category: "Evidence" | "Artifact"; id: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [row] =
      input.category === "Evidence"
        ? await db
            .select({ file: storedFiles })
            .from(evidenceFileVersions)
            .innerJoin(storedFiles, eq(storedFiles.id, evidenceFileVersions.fileId))
            .innerJoin(
              evidenceRenditions,
              eq(evidenceRenditions.id, evidenceFileVersions.renditionId),
            )
            .innerJoin(evidenceDocuments, eq(evidenceDocuments.id, evidenceRenditions.documentId))
            .where(
              and(
                eq(evidenceRenditions.id, input.id),
                eq(evidenceDocuments.userId, user.id),
                eq(storedFiles.userId, user.id),
              ),
            )
            .orderBy(desc(evidenceFileVersions.version))
            .limit(1)
        : await db
            .select({ file: storedFiles })
            .from(artifactVersions)
            .innerJoin(storedFiles, eq(storedFiles.id, artifactVersions.fileId))
            .innerJoin(artifacts, eq(artifacts.id, artifactVersions.artifactId))
            .where(
              and(
                eq(artifacts.id, input.id),
                eq(artifacts.userId, user.id),
                eq(storedFiles.userId, user.id),
              ),
            )
            .orderBy(desc(artifactVersions.version))
            .limit(1);

    if (!row?.file.contentBase64) throw new Error("File content is unavailable.");
    return {
      base64: row.file.contentBase64,
      byteSize: row.file.byteSize,
      contentType: row.file.contentType,
      fileName: row.file.originalName,
    };
  },
);

export const appendDocument = createServerOnlyFn(
  async (input: Omit<DocumentSummary, "id" | "version" | "updatedAt"> & { base64: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [file] = await db
      .insert(storedFiles)
      .values({
        byteSize: input.byteSize,
        checksum: createHash("sha256").update(input.base64).digest("hex"),
        contentBase64: input.base64,
        contentType: input.contentType,
        originalName: input.fileName,
        storageKey: `${user.id}/${crypto.randomUUID()}/${input.fileName}`,
        userId: user.id,
      })
      .returning();

    let id: string;
    if (input.category === "Evidence") {
      const [document] = await db
        .insert(evidenceDocuments)
        .values({ name: input.name, userId: user.id })
        .returning();
      const [rendition] = await db
        .insert(evidenceRenditions)
        .values({
          certified: input.certified,
          documentId: document.id,
          kind: input.rendition === "Original" ? "original" : "translation",
          locale: input.language.toLowerCase() as ContentLocale,
        })
        .returning();
      await db
        .insert(evidenceFileVersions)
        .values({ fileId: file.id, renditionId: rendition.id, version: 1 });
      id = rendition.id;
    } else {
      const [artifact] = await db
        .insert(artifacts)
        .values({
          locale: input.language.toLowerCase() as ContentLocale,
          name: input.name,
          type: input.rendition === "Resume" ? "resume" : "motivation_letter",
          userId: user.id,
        })
        .returning();
      await db
        .insert(artifactVersions)
        .values({ artifactId: artifact.id, fileId: file.id, sourceSnapshot: {}, version: 1 });
      id = artifact.id;
    }
    await recordActivity(
      db,
      user.id,
      "Document uploaded",
      `${input.name} · ${input.language}`,
      "blue",
    );
    const { base64: _base64, ...documentInput } = input;
    return { ...documentInput, id, updatedAt: dateOnly(file.createdAt) ?? "", version: "v1" };
  },
);

export const updateDocumentRecord = createServerOnlyFn(
  async (input: {
    id: string;
    category: "Evidence" | "Artifact";
    name: string;
    language: "EN" | "FR";
    rendition: DocumentRendition;
    certified: boolean;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    if (input.category === "Evidence") {
      const [row] = await db
        .select({ document: evidenceDocuments, rendition: evidenceRenditions })
        .from(evidenceRenditions)
        .innerJoin(evidenceDocuments, eq(evidenceRenditions.documentId, evidenceDocuments.id))
        .where(and(eq(evidenceRenditions.id, input.id), eq(evidenceDocuments.userId, user.id)))
        .limit(1);
      if (!row) throw new Error("Document not found");
      await db
        .update(evidenceDocuments)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(evidenceDocuments.id, row.document.id));
      await db
        .update(evidenceRenditions)
        .set({
          certified: input.certified,
          kind: input.rendition === "Original" ? "original" : "translation",
          locale: input.language.toLowerCase() as ContentLocale,
          updatedAt: new Date(),
        })
        .where(eq(evidenceRenditions.id, input.id));
    } else {
      const [artifact] = await db
        .select()
        .from(artifacts)
        .where(and(eq(artifacts.id, input.id), eq(artifacts.userId, user.id)))
        .limit(1);
      if (!artifact) throw new Error("Document not found");
      await db
        .update(artifacts)
        .set({
          locale: input.language.toLowerCase() as ContentLocale,
          name: input.name,
          type: input.rendition === "Resume" ? "resume" : "motivation_letter",
          updatedAt: new Date(),
        })
        .where(eq(artifacts.id, input.id));
    }
    return (await readDocuments()).find((document) => document.id === input.id) ?? null;
  },
);

export const deleteDocumentRecord = createServerOnlyFn(
  async (input: { id: string; category: "Evidence" | "Artifact" }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    if (input.category === "Evidence") {
      const [row] = await db
        .select({ document: evidenceDocuments, rendition: evidenceRenditions })
        .from(evidenceRenditions)
        .innerJoin(evidenceDocuments, eq(evidenceRenditions.documentId, evidenceDocuments.id))
        .where(and(eq(evidenceRenditions.id, input.id), eq(evidenceDocuments.userId, user.id)))
        .limit(1);
      if (!row) throw new Error("Document not found");
      const versions = await db
        .delete(evidenceFileVersions)
        .where(eq(evidenceFileVersions.renditionId, input.id))
        .returning({ fileId: evidenceFileVersions.fileId });
      await db.delete(evidenceRenditions).where(eq(evidenceRenditions.id, input.id));
      const siblings = await db
        .select({ id: evidenceRenditions.id })
        .from(evidenceRenditions)
        .where(eq(evidenceRenditions.documentId, row.document.id))
        .limit(1);
      if (!siblings.length)
        await db.delete(evidenceDocuments).where(eq(evidenceDocuments.id, row.document.id));
      if (versions.length)
        await db.delete(storedFiles).where(
          inArray(
            storedFiles.id,
            versions.map((version) => version.fileId),
          ),
        );
    } else {
      const [artifact] = await db
        .select({ id: artifacts.id })
        .from(artifacts)
        .where(and(eq(artifacts.id, input.id), eq(artifacts.userId, user.id)))
        .limit(1);
      if (!artifact) throw new Error("Document not found");
      const versions = await db
        .delete(artifactVersions)
        .where(eq(artifactVersions.artifactId, input.id))
        .returning({ fileId: artifactVersions.fileId });
      await db.delete(artifacts).where(eq(artifacts.id, input.id));
      const fileIds = versions.flatMap((version) => (version.fileId ? [version.fileId] : []));
      if (fileIds.length) await db.delete(storedFiles).where(inArray(storedFiles.id, fileIds));
    }
    return { id: input.id };
  },
);

async function profileDetail(db: Database, user: AuthenticatedUser, profileId: string) {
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
  const primaryContent = profileContent(profileContentRows, profile.primaryLocale);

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
      en: profileContent(profileContentRows, "en"),
      fr: profileContent(profileContentRows, "fr"),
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
  const user = await workspaceUserById(db, userId);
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
    const content = profileContent(localized, profile.primaryLocale);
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
  const user = await workspaceUser(getDatabase());
  return readProfilesForUser(user.id);
});

export async function readProfileForUser(userId: string, profileId: string) {
  const db = getDatabase();
  const user = await workspaceUserById(db, userId);
  return profileDetail(db, user, profileId);
}

export const readProfile = createServerOnlyFn(async (profileId: string) => {
  const user = await workspaceUser(getDatabase());
  return readProfileForUser(user.id, profileId);
});

export const readCareerLibrary = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await workspaceUser(db);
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

export const createProfileRecord = createServerOnlyFn(
  async (input: {
    primaryLocale: ContentLocale;
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
    selectedLinkIds: string[];
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const primary = localizedProfileInput(input, input.primaryLocale);
    const [created] = await db
      .insert(profiles)
      .values({
        completeness: 20,
        primaryLocale: input.primaryLocale,
        userId: user.id,
      })
      .returning();
    await db.insert(profileContents).values(profileContentValues(created.id, input));
    await replaceProfileLinks(db, user.id, created.id, input.selectedLinkIds);
    await recordActivity(db, user.id, "Profile created", primary.name, "violet");
    return profileDetail(db, user, created.id);
  },
);

export const updateProfileRecord = createServerOnlyFn(
  async (input: {
    id: string;
    primaryLocale: ContentLocale;
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
    selectedLinkIds: string[];
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const primary = localizedProfileInput(input, input.primaryLocale);
    const [updated] = await db
      .update(profiles)
      .set({
        primaryLocale: input.primaryLocale,
        updatedAt: new Date(),
      })
      .where(and(eq(profiles.id, input.id), eq(profiles.userId, user.id)))
      .returning();
    if (!updated) throw new Error("Profile not found");
    for (const value of profileContentValues(updated.id, input))
      await db
        .insert(profileContents)
        .values(value)
        .onConflictDoUpdate({
          set: {
            headline: value.headline,
            name: value.name,
            summary: value.summary,
            updatedAt: new Date(),
          },
          target: [profileContents.profileId, profileContents.locale],
        });
    await replaceProfileLinks(db, user.id, updated.id, input.selectedLinkIds);
    await recordActivity(db, user.id, "Profile updated", primary.name, "green");
    return profileDetail(db, user, updated.id);
  },
);

function profileContent(rows: (typeof profileContents.$inferSelect)[], locale: ContentLocale) {
  const value = rows.find((row) => row.locale === locale);
  return {
    headline: value?.headline ?? "",
    name: value?.name ?? "",
    summary: value?.summary ?? "",
  };
}

function localizedProfileInput(
  input: {
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
  },
  locale: ContentLocale,
) {
  return locale === "en"
    ? { headline: input.enHeadline, name: input.enName, summary: input.enSummary }
    : { headline: input.frHeadline, name: input.frName, summary: input.frSummary };
}

function profileContentValues(
  profileId: string,
  input: {
    enHeadline: string;
    enName: string;
    enSummary: string;
    frHeadline: string;
    frName: string;
    frSummary: string;
  },
) {
  return [
    {
      headline: input.enHeadline,
      locale: "en" as const,
      name: input.enName,
      profileId,
      summary: input.enSummary,
    },
    {
      headline: input.frHeadline,
      locale: "fr" as const,
      name: input.frName,
      profileId,
      summary: input.frSummary,
    },
  ];
}

async function replaceProfileLinks(
  db: Database,
  userId: string,
  profileId: string,
  selectedLinkIds: string[],
) {
  await db.delete(profileLinks).where(eq(profileLinks.profileId, profileId));
  if (!selectedLinkIds.length) return;
  const ownedLinks = await db
    .select({ id: userLinks.id })
    .from(userLinks)
    .where(and(eq(userLinks.userId, userId), inArray(userLinks.id, selectedLinkIds)));
  if (ownedLinks.length)
    await db
      .insert(profileLinks)
      .values(ownedLinks.map((link) => ({ profileId, userLinkId: link.id })));
}

export const deleteProfileRecord = createServerOnlyFn(async (profileId: string) => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const current = await profileDetail(db, user, profileId);
  if (!current) throw new Error("Profile not found");
  const [deleted] = await db
    .delete(profiles)
    .where(and(eq(profiles.id, profileId), eq(profiles.userId, user.id)))
    .returning({ id: profiles.id });
  if (!deleted) throw new Error("Profile not found");
  await recordActivity(db, user.id, "Profile deleted", current.name, "amber");
  return deleted;
});

export const createCareerItemRecord = createServerOnlyFn(
  async (input: {
    associatedWith: string;
    cause: string;
    contributors: string;
    credentialId: string;
    current: boolean;
    endDate: string | null;
    enDescription: string;
    enDetails: string;
    enSubtitle: string;
    enTitle: string;
    frDescription: string;
    frDetails: string;
    frSubtitle: string;
    frTitle: string;
    kind: ProfileItemKind;
    organization: string;
    mediaUrls: string;
    proficiency: string;
    score: string;
    skills: string;
    startDate: string | null;
    url: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [item] = await db
      .insert(profileItems)
      .values({
        associatedWith: input.associatedWith,
        cause: input.cause,
        contributors: splitList(input.contributors),
        credentialId: input.credentialId,
        current: input.current,
        endDate: input.current ? null : input.endDate,
        kind: input.kind,
        mediaUrls: splitLines(input.mediaUrls),
        organization: input.organization,
        proficiency: input.proficiency,
        score: input.score,
        skills: splitList(input.skills),
        startDate: input.startDate,
        url: input.url,
        userId: user.id,
      })
      .returning();
    await db.insert(profileItemContents).values([
      {
        description: input.enDescription,
        details: input.enDetails,
        itemId: item.id,
        locale: "en",
        subtitle: input.enSubtitle,
        title: input.enTitle,
      },
      {
        description: input.frDescription,
        details: input.frDetails,
        itemId: item.id,
        locale: "fr",
        subtitle: input.frSubtitle,
        title: input.frTitle,
      },
    ]);
    return { id: item.id };
  },
);

export const createCareerExperienceRecord = createServerOnlyFn(
  async (input: {
    current: boolean;
    employmentType: string;
    endDate: string | null;
    enSummary: string;
    enTitle: string;
    frSummary: string;
    frTitle: string;
    location: string;
    locationType: string;
    organization: string;
    skills: string;
    startDate: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [experience] = await db
      .insert(profileExperiences)
      .values({
        current: input.current,
        employmentType: input.employmentType,
        endDate: input.current ? null : input.endDate,
        location: input.location,
        locationType: input.locationType,
        organization: input.organization,
        skills: splitList(input.skills),
        startDate: input.startDate,
        userId: user.id,
      })
      .returning();
    await db.insert(profileExperienceContents).values([
      {
        experienceId: experience.id,
        locale: "en",
        reviewed: true,
        summary: input.enSummary,
        title: input.enTitle,
      },
      {
        experienceId: experience.id,
        locale: "fr",
        reviewed: Boolean(input.frTitle),
        summary: input.frSummary,
        title: input.frTitle,
      },
    ]);
    return { id: experience.id };
  },
);

export const updateCareerItemRecord = createServerOnlyFn(
  async (input: {
    associatedWith: string;
    cause: string;
    contributors: string;
    credentialId: string;
    current: boolean;
    endDate: string | null;
    enDescription: string;
    enDetails: string;
    enSubtitle: string;
    enTitle: string;
    frDescription: string;
    frDetails: string;
    frSubtitle: string;
    frTitle: string;
    id: string;
    kind: ProfileItemKind;
    mediaUrls: string;
    organization: string;
    proficiency: string;
    score: string;
    skills: string;
    startDate: string | null;
    url: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    return db.transaction(async (tx) => {
      const [item] = await tx
        .update(profileItems)
        .set({
          associatedWith: input.associatedWith,
          cause: input.cause,
          contributors: splitList(input.contributors),
          credentialId: input.credentialId,
          current: input.current,
          endDate: input.current ? null : input.endDate,
          kind: input.kind,
          mediaUrls: splitLines(input.mediaUrls),
          organization: input.organization,
          proficiency: input.proficiency,
          score: input.score,
          skills: splitList(input.skills),
          startDate: input.startDate,
          updatedAt: new Date(),
          url: input.url,
        })
        .where(and(eq(profileItems.id, input.id), eq(profileItems.userId, user.id)))
        .returning({ id: profileItems.id });
      if (!item) throw new Error("Career entry not found");
      await tx.delete(profileItemContents).where(eq(profileItemContents.itemId, item.id));
      await tx.insert(profileItemContents).values([
        {
          description: input.enDescription,
          details: input.enDetails,
          itemId: item.id,
          locale: "en",
          subtitle: input.enSubtitle,
          title: input.enTitle,
        },
        {
          description: input.frDescription,
          details: input.frDetails,
          itemId: item.id,
          locale: "fr",
          subtitle: input.frSubtitle,
          title: input.frTitle,
        },
      ]);
      return item;
    });
  },
);

export const updateCareerExperienceRecord = createServerOnlyFn(
  async (input: {
    current: boolean;
    employmentType: string;
    endDate: string | null;
    enSummary: string;
    enTitle: string;
    frSummary: string;
    frTitle: string;
    id: string;
    location: string;
    locationType: string;
    organization: string;
    skills: string;
    startDate: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    return db.transaction(async (tx) => {
      const [experience] = await tx
        .update(profileExperiences)
        .set({
          current: input.current,
          employmentType: input.employmentType,
          endDate: input.current ? null : input.endDate,
          location: input.location,
          locationType: input.locationType,
          organization: input.organization,
          skills: splitList(input.skills),
          startDate: input.startDate,
          updatedAt: new Date(),
        })
        .where(and(eq(profileExperiences.id, input.id), eq(profileExperiences.userId, user.id)))
        .returning({ id: profileExperiences.id });
      if (!experience) throw new Error("Experience not found");
      await tx
        .delete(profileExperienceContents)
        .where(eq(profileExperienceContents.experienceId, experience.id));
      await tx.insert(profileExperienceContents).values([
        {
          experienceId: experience.id,
          locale: "en",
          reviewed: true,
          summary: input.enSummary,
          title: input.enTitle,
        },
        {
          experienceId: experience.id,
          locale: "fr",
          reviewed: Boolean(input.frTitle),
          summary: input.frSummary,
          title: input.frTitle,
        },
      ]);
      return experience;
    });
  },
);

export const deleteCareerItemRecord = createServerOnlyFn(async (itemId: string) => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const [deleted] = await db
    .delete(profileItems)
    .where(and(eq(profileItems.id, itemId), eq(profileItems.userId, user.id)))
    .returning({ id: profileItems.id });
  if (!deleted) throw new Error("Career entry not found");
  return deleted;
});

export const deleteCareerExperienceRecord = createServerOnlyFn(async (experienceId: string) => {
  const db = getDatabase();
  const user = await workspaceUser(db);
  const [deleted] = await db
    .delete(profileExperiences)
    .where(and(eq(profileExperiences.id, experienceId), eq(profileExperiences.userId, user.id)))
    .returning({ id: profileExperiences.id });
  if (!deleted) throw new Error("Experience not found");
  return deleted;
});

export const createProfileItemRecord = createServerOnlyFn(
  async (input: {
    associatedWith: string;
    cause: string;
    contributors: string;
    credentialId: string;
    current: boolean;
    endDate: string | null;
    enDescription: string;
    enDetails: string;
    enSubtitle: string;
    enTitle: string;
    frDescription: string;
    frDetails: string;
    frSubtitle: string;
    frTitle: string;
    kind: ProfileItemKind;
    organization: string;
    mediaUrls: string;
    profileId: string;
    proficiency: string;
    score: string;
    skills: string;
    startDate: string | null;
    url: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");
    const siblings = await db
      .select({ id: profileItemLinks.itemId })
      .from(profileItemLinks)
      .innerJoin(profileItems, eq(profileItemLinks.itemId, profileItems.id))
      .where(
        and(eq(profileItemLinks.profileId, input.profileId), eq(profileItems.kind, input.kind)),
      );
    const [item] = await db
      .insert(profileItems)
      .values({
        associatedWith: input.associatedWith,
        cause: input.cause,
        contributors: splitList(input.contributors),
        credentialId: input.credentialId,
        current: input.current,
        endDate: input.current ? null : input.endDate,
        kind: input.kind,
        mediaUrls: splitLines(input.mediaUrls),
        organization: input.organization,
        proficiency: input.proficiency,
        score: input.score,
        skills: splitList(input.skills),
        startDate: input.startDate,
        url: input.url,
        userId: user.id,
      })
      .returning();
    await db.insert(profileItemLinks).values({
      itemId: item.id,
      position: siblings.length,
      profileId: input.profileId,
    });
    await db.insert(profileItemContents).values([
      {
        description: input.enDescription,
        details: input.enDetails,
        itemId: item.id,
        locale: "en",
        subtitle: input.enSubtitle,
        title: input.enTitle,
      },
      {
        description: input.frDescription,
        details: input.frDetails,
        itemId: item.id,
        locale: "fr",
        subtitle: input.frSubtitle,
        title: input.frTitle,
      },
    ]);
    await db
      .update(profiles)
      .set({ updatedAt: new Date() })
      .where(eq(profiles.id, input.profileId));
    return profileDetail(db, user, input.profileId);
  },
);

export const deleteProfileItemRecord = createServerOnlyFn(
  async (input: { itemId: string; profileId: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");
    await db
      .delete(profileItemLinks)
      .where(
        and(
          eq(profileItemLinks.itemId, input.itemId),
          eq(profileItemLinks.profileId, input.profileId),
        ),
      );
    return profileDetail(db, user, input.profileId);
  },
);

export const linkProfileItemRecord = createServerOnlyFn(
  async (input: { itemId: string; profileId: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    const [item] = await db
      .select({ id: profileItems.id })
      .from(profileItems)
      .where(and(eq(profileItems.id, input.itemId), eq(profileItems.userId, user.id)))
      .limit(1);
    if (!profile || !item) throw new Error("Reusable entry not found");
    const siblings = await db
      .select({ id: profileItemLinks.itemId })
      .from(profileItemLinks)
      .where(eq(profileItemLinks.profileId, input.profileId));
    await db
      .insert(profileItemLinks)
      .values({ itemId: input.itemId, position: siblings.length, profileId: input.profileId })
      .onConflictDoNothing();
    return profileDetail(db, user, input.profileId);
  },
);

export const createProfileExperience = createServerOnlyFn(
  async (input: {
    profileId: string;
    organization: string;
    startDate: string;
    endDate: string | null;
    current: boolean;
    employmentType: string;
    enTitle: string;
    enSummary: string;
    frTitle: string;
    frSummary: string;
    location: string;
    locationType: string;
    skills: string;
  }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");
    const [experience] = await db
      .insert(profileExperiences)
      .values({
        current: input.current,
        employmentType: input.employmentType,
        endDate: input.current ? null : input.endDate,
        location: input.location,
        locationType: input.locationType,
        organization: input.organization,
        skills: splitList(input.skills),
        startDate: input.startDate,
        userId: user.id,
      })
      .returning();
    const linkedExperiences = await db
      .select({ id: profileExperienceLinks.experienceId })
      .from(profileExperienceLinks)
      .where(eq(profileExperienceLinks.profileId, input.profileId));
    await db.insert(profileExperienceLinks).values({
      experienceId: experience.id,
      position: linkedExperiences.length,
      profileId: input.profileId,
    });
    await db.insert(profileExperienceContents).values([
      {
        experienceId: experience.id,
        locale: "en",
        reviewed: true,
        summary: input.enSummary,
        title: input.enTitle,
      },
      {
        experienceId: experience.id,
        locale: "fr",
        reviewed: Boolean(input.frTitle),
        summary: input.frSummary,
        title: input.frTitle,
      },
    ]);
    await db
      .update(profiles)
      .set({ updatedAt: new Date() })
      .where(eq(profiles.id, input.profileId));
    return profileDetail(db, user, input.profileId);
  },
);

export const deleteProfileExperience = createServerOnlyFn(
  async (input: { profileId: string; experienceId: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");
    await db
      .delete(profileExperienceLinks)
      .where(
        and(
          eq(profileExperienceLinks.experienceId, input.experienceId),
          eq(profileExperienceLinks.profileId, input.profileId),
        ),
      );
    return profileDetail(db, user, input.profileId);
  },
);

export const linkProfileExperience = createServerOnlyFn(
  async (input: { experienceId: string; profileId: string }) => {
    const db = getDatabase();
    const user = await workspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    const [experience] = await db
      .select({ id: profileExperiences.id })
      .from(profileExperiences)
      .where(
        and(eq(profileExperiences.id, input.experienceId), eq(profileExperiences.userId, user.id)),
      )
      .limit(1);
    if (!profile || !experience) throw new Error("Reusable experience not found");
    const siblings = await db
      .select({ id: profileExperienceLinks.experienceId })
      .from(profileExperienceLinks)
      .where(eq(profileExperienceLinks.profileId, input.profileId));
    await db
      .insert(profileExperienceLinks)
      .values({
        experienceId: input.experienceId,
        position: siblings.length,
        profileId: input.profileId,
      })
      .onConflictDoNothing();
    return profileDetail(db, user, input.profileId);
  },
);

function defaultRequirements(
  applicationId: string,
): (typeof applicationRequirements.$inferInsert)[] {
  return [
    ["Resume", "Attach the resume tailored to this opportunity"],
    ["Academic transcript", "Attach the most recent academic transcript"],
    ["Passport or identity document", "Attach a valid identity document"],
    ["Motivation letter", "Prepare a motivation letter for this application"],
    ["References", "Confirm the requested professional or academic references"],
    ["Final review", "Review every field before submission"],
  ].map(([title, description], position) => ({
    applicationId,
    completed: false,
    description,
    position,
    title,
  }));
}

async function recordActivity(
  db: Database,
  userId: string,
  title: string,
  detail: string,
  tone: ActivityItem["tone"],
) {
  await db.insert(workspaceActivities).values({ detail, title, tone, userId });
}

function statusLabel(status: ApplicationStatus) {
  return status.replace("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTimelineDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(date);
}

function formatActivityDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
  }).format(date);
}

function activityTone(value: string): ActivityItem["tone"] {
  return value === "green" || value === "amber" || value === "violet" ? value : "blue";
}

function artifactRendition(type: typeof artifacts.$inferSelect.type): DocumentRendition {
  return type === "resume" ? "Resume" : "Motivation letter";
}

function experiencePeriod(startDate: string | null, endDate: string | null, current: boolean) {
  const year = (value: string | null) => (value ? value.slice(0, 4) : "—");
  return `${year(startDate)} — ${current ? "Present" : year(endDate)}`;
}
