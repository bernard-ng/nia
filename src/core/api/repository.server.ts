import { eq } from "drizzle-orm";

import type { getDatabase } from "~/core/lib/db/client.server";
import { activities, users } from "~/core/lib/db/schema";
import { requireAuthenticatedUser } from "~/features/auth/server/auth.functions";

import { getCurrentActor } from "./actor.server";

export type Database = ReturnType<typeof getDatabase>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type User = typeof users.$inferSelect;

export async function findUser(db: Database, userId: string): Promise<User> {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw new Error("Authenticated user not found");
  return user;
}

export async function currentUser(db: Database): Promise<User> {
  const actor = getCurrentActor();
  if (actor) return findUser(db, actor.userId);

  const authenticated = await requireAuthenticatedUser();
  return findUser(db, authenticated.id);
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

export async function recordActivity(
  db: Database,
  userId: string,
  title: string,
  detail: string,
  tone: string,
) {
  await db.insert(activities).values({ detail, title, tone, userId });
}
