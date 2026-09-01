import { createServerOnlyFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";

import { currentUser } from "~/core/api/repository.server";
import { getDatabase } from "~/core/lib/db/client.server";
import { activities } from "~/core/lib/db/schema";

import type { ActivityItem } from "./dashboard.contracts";

export const readActivity = createServerOnlyFn(async (): Promise<ActivityItem[]> => {
  const db = getDatabase();
  const user = await currentUser(db);
  const rows = await db
    .select()
    .from(activities)
    .where(eq(activities.userId, user.id))
    .orderBy(desc(activities.occurredAt))
    .limit(5);
  return rows.map((row) => ({
    detail: row.detail,
    id: row.id,
    timestamp: formatActivityDate(row.occurredAt),
    title: row.title,
    tone: activityTone(row.tone),
  }));
});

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
