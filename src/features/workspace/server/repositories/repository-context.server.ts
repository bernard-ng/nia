import { eq } from "drizzle-orm";

import type { getDatabase } from "~/core/lib/db/client.server";
import { users, workspaceActivities } from "~/core/lib/db/schema";
import { requireAuthenticatedUser } from "~/features/auth/server/auth.functions";

import { getCurrentWorkspaceActor } from "../application/workspace-actor.server";

export type WorkspaceDatabase = ReturnType<typeof getDatabase>;
export type WorkspaceTransaction = Parameters<Parameters<WorkspaceDatabase["transaction"]>[0]>[0];
export type WorkspaceUser = typeof users.$inferSelect;

export async function findWorkspaceUser(
  db: WorkspaceDatabase,
  userId: string,
): Promise<WorkspaceUser> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new Error("Authenticated user not found");
  return user;
}

export async function currentWorkspaceUser(db: WorkspaceDatabase): Promise<WorkspaceUser> {
  const actor = getCurrentWorkspaceActor();
  if (actor) return findWorkspaceUser(db, actor.userId);

  const authenticated = await requireAuthenticatedUser();
  return findWorkspaceUser(db, authenticated.id);
}

export function toDateOnly(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null;
}

export function splitCommaSeparated(value: string) {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function splitNonEmptyLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export async function recordWorkspaceActivity(
  db: WorkspaceDatabase,
  userId: string,
  title: string,
  detail: string,
  tone: string,
) {
  await db.insert(workspaceActivities).values({ detail, title, tone, userId });
}
