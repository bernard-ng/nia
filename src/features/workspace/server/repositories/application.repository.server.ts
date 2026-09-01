import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { getDatabase } from "~/core/lib/db/client.server";
import {
  applicationRequirements,
  applicationStatusHistory,
  applications,
  opportunities,
  profileContents,
  profiles,
  workspaceActivities,
} from "~/core/lib/db/schema";
import type {
  ApplicationPriority,
  ApplicationStatus,
  ApplicationSummary,
  ContentLocale,
} from "~/features/workspace/domain/types";

import { closeExpiredOpportunitiesForUser } from "./opportunity.repository.server";
import {
  type WorkspaceDatabase,
  currentWorkspaceUser,
  findWorkspaceUser,
  toDateOnly,
} from "./repository-context.server";

export async function readApplicationsForUser(userId: string) {
  const db = getDatabase();
  await findWorkspaceUser(db, userId);
  return applicationSummaries(db, userId);
}

export async function readApplicationDetailForUser(userId: string, id: string) {
  const db = getDatabase();
  await findWorkspaceUser(db, userId);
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
  const user = await currentWorkspaceUser(getDatabase());
  return readApplicationsForUser(user.id);
});

export const readApplicationDetail = createServerOnlyFn(async (id: string) => {
  const user = await currentWorkspaceUser(getDatabase());
  return readApplicationDetailForUser(user.id, id);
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
  const user = await findWorkspaceUser(db, userId);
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

  const applicationId = await db.transaction(async (transaction) => {
    const [created] = await transaction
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
      .returning({ id: applications.id });
    await transaction.insert(applicationRequirements).values(defaultRequirements(created.id));
    await transaction
      .insert(applicationStatusHistory)
      .values({ applicationId: created.id, toStatus: "preparing" });
    await transaction.insert(workspaceActivities).values({
      detail: `${opportunity.organization} · ${opportunity.title}`,
      title: "Application created",
      tone: "violet",
      userId: user.id,
    });
    return created.id;
  });

  const summaries = await applicationSummaries(db, user.id);
  const summary = summaries.find((item) => item.id === applicationId);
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
    const user = await currentWorkspaceUser(getDatabase());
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
    const user = await currentWorkspaceUser(db);
    const [profile] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(and(eq(profiles.id, input.profileId), eq(profiles.userId, user.id)))
      .limit(1);
    if (!profile) throw new Error("Profile not found");

    await db.transaction(async (transaction) => {
      const [current] = await transaction
        .select()
        .from(applications)
        .where(and(eq(applications.id, input.id), eq(applications.userId, user.id)))
        .limit(1);
      if (!current) throw new Error("Application not found");
      await transaction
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
        await transaction.insert(applicationStatusHistory).values({
          applicationId: current.id,
          fromStatus: current.status,
          toStatus: input.status,
        });
      await transaction.insert(workspaceActivities).values({
        detail: input.nextAction,
        title: "Application updated",
        tone: "green",
        userId: user.id,
      });
    });
    return readApplicationDetailForUser(user.id, input.id);
  },
);

export async function setApplicationStatusRecordForUser(
  userId: string,
  input: { id: string; status: ApplicationStatus },
) {
  const db = getDatabase();
  const user = await findWorkspaceUser(db, userId);
  return db.transaction(async (transaction) => {
    const [current] = await transaction
      .select()
      .from(applications)
      .where(and(eq(applications.id, input.id), eq(applications.userId, user.id)))
      .limit(1);
    if (!current) throw new Error("Application not found");
    if (current.status === input.status) return current;

    const [updated] = await transaction
      .update(applications)
      .set({
        status: input.status,
        submittedAt:
          input.status === "submitted" && !current.submittedAt ? new Date() : current.submittedAt,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, current.id))
      .returning();
    await transaction.insert(applicationStatusHistory).values({
      applicationId: current.id,
      fromStatus: current.status,
      toStatus: input.status,
    });
    await transaction.insert(workspaceActivities).values({
      detail: statusLabel(input.status),
      title: "Application status changed",
      tone: "green",
      userId: user.id,
    });
    return updated;
  });
}

export const setApplicationStatusRecord = createServerOnlyFn(
  async (input: { id: string; status: ApplicationStatus }) => {
    const user = await currentWorkspaceUser(getDatabase());
    return setApplicationStatusRecordForUser(user.id, input);
  },
);

export const deleteApplicationRecord = createServerOnlyFn(async (id: string) => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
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
  const user = await findWorkspaceUser(db, userId);
  await assertOwnedApplication(db, user.id, input.applicationId);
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
    const user = await currentWorkspaceUser(getDatabase());
    return setRequirementCompletedRecordForUser(user.id, input);
  },
);

export const createRequirementRecord = createServerOnlyFn(
  async (input: { applicationId: string; title: string; description: string }) => {
    const db = getDatabase();
    const user = await currentWorkspaceUser(db);
    await assertOwnedApplication(db, user.id, input.applicationId);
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
    const user = await currentWorkspaceUser(db);
    await assertOwnedApplication(db, user.id, input.applicationId);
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

async function applicationSummaries(
  db: WorkspaceDatabase,
  userId: string,
): Promise<ApplicationSummary[]> {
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
      deadline: toDateOnly(opportunity.deadline),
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

async function assertOwnedApplication(
  db: WorkspaceDatabase,
  userId: string,
  applicationId: string,
) {
  const [application] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)))
    .limit(1);
  if (!application) throw new Error("Application not found");
  return application;
}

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
