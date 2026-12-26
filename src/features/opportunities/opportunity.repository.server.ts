import { createServerOnlyFn } from "@tanstack/react-start";
import { and, asc, desc, eq, gte, isNull, lt } from "drizzle-orm";

import type { ContentLocale } from "~/core/api/contracts";
import { currentUser, findUser, toDateOnly } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import { activities, applications, opportunities } from "~/core/lib/db/schema";

import { opportunityIdentity } from "./model/opportunity-identity";
import type {
  ImportedOpportunity,
  OpportunityStatus,
  OpportunitySummary,
} from "./opportunity.contracts";

export async function closeExpiredOpportunitiesForUser(
  userId: string,
  today = new Date().toISOString().slice(0, 10),
) {
  const db = getDatabase();
  await findUser(db, userId);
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
    const user = await currentUser(getDatabase());
    return closeExpiredOpportunitiesForUser(user.id, today);
  },
);

export async function readOpportunitiesForUser(userId: string) {
  const db = getDatabase();
  await findUser(db, userId);
  const rows = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.userId, userId))
    .orderBy(desc(opportunities.createdAt));
  return rows.map(opportunitySummary);
}

export const readOpportunities = createServerOnlyFn(async () => {
  const user = await currentUser(getDatabase());
  return readOpportunitiesForUser(user.id);
});

export const readOpenOpportunities = createServerOnlyFn(async () => {
  const db = getDatabase();
  const user = await currentUser(db);
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const rows = await db
    .select({ opportunity: opportunities })
    .from(opportunities)
    .leftJoin(applications, eq(applications.opportunityId, opportunities.id))
    .where(
      and(
        eq(opportunities.userId, user.id),
        eq(opportunities.status, "open"),
        gte(opportunities.deadline, today),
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
  const user = await findUser(db, userId);
  return db.transaction(async (transaction) => {
    const [created] = await transaction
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
    await transaction.insert(activities).values({
      detail: `${created.organization} · ${created.title}`,
      title: "Opportunity added",
      tone: "blue",
      userId: user.id,
    });
    return opportunitySummary(created);
  });
}

export const appendOpportunity = createServerOnlyFn(
  async (input: Omit<OpportunitySummary, "id">) => {
    const user = await currentUser(getDatabase());
    return appendOpportunityForUser(user.id, input);
  },
);

/** Adds the opportunities that the account does not have yet, so a file can be imported again after a correction. */
export async function appendOpportunitiesForUser(
  userId: string,
  imported: readonly ImportedOpportunity[],
) {
  const db = getDatabase();
  const existing = await readOpportunitiesForUser(userId);
  const identities = new Set(existing.map(opportunityIdentity));
  const added = imported.filter((opportunity) => {
    const identity = opportunityIdentity(opportunity);
    const isNew = !identities.has(identity);
    identities.add(identity);

    return isNew;
  });

  if (added.length > 0) {
    await db.transaction(async (transaction) => {
      await transaction.insert(opportunities).values(
        added.map((opportunity) => ({
          ...opportunity,
          deadline: new Date(`${opportunity.deadline}T12:00:00.000Z`),
          userId,
        })),
      );
      await transaction.insert(activities).values({
        detail: `${added.length} from a file`,
        title: "Opportunities imported",
        tone: "blue",
        userId,
      });
    });
  }

  return { added: added.length, skipped: imported.length - added.length };
}

export const updateOpportunityStatus = createServerOnlyFn(
  async (input: { id: string; status: OpportunityStatus }) => {
    const db = getDatabase();
    const user = await currentUser(db);
    await closeExpiredOpportunitiesForUser(user.id);
    return db.transaction(async (transaction) => {
      const [current] = await transaction
        .select()
        .from(opportunities)
        .where(and(eq(opportunities.id, input.id), eq(opportunities.userId, user.id)))
        .limit(1);
      if (!current) throw new Error("Opportunity not found");
      if (input.status === "open" && current.deadline && current.deadline < new Date())
        throw new Error("Expired opportunities cannot be reopened");

      const [updated] = await transaction
        .update(opportunities)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(opportunities.id, current.id))
        .returning();
      await transaction.insert(activities).values({
        detail: `${updated.organization} · ${updated.title}`,
        title: `Opportunity ${input.status}`,
        tone: input.status === "open" ? "green" : "amber",
        userId: user.id,
      });
      return opportunitySummary(updated);
    });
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
    const user = await currentUser(db);
    return db.transaction(async (transaction) => {
      const [updated] = await transaction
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
      await transaction.insert(activities).values({
        detail: `${updated.organization} · ${updated.title}`,
        title: "Opportunity updated",
        tone: "green",
        userId: user.id,
      });
      return opportunitySummary(updated);
    });
  },
);

export const deleteOpportunityRecord = createServerOnlyFn(async (id: string) => {
  const db = getDatabase();
  const user = await currentUser(db);
  return db.transaction(async (transaction) => {
    const [deleted] = await transaction
      .delete(opportunities)
      .where(and(eq(opportunities.id, id), eq(opportunities.userId, user.id)))
      .returning({ id: opportunities.id, title: opportunities.title });
    if (!deleted) throw new Error("Opportunity not found or still linked to an application");
    await transaction.insert(activities).values({
      detail: deleted.title,
      title: "Opportunity deleted",
      tone: "amber",
      userId: user.id,
    });
    return deleted;
  });
});

function opportunitySummary(row: typeof opportunities.$inferSelect): OpportunitySummary {
  return {
    deadline: toDateOnly(row.deadline) ?? "",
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
