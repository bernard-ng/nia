import { createServerOnlyFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";

import { getDatabase } from "~/core/lib/db/client.server";
import { workspaceActivities } from "~/core/lib/db/schema";
import type { ActivityItem } from "~/features/workspace/domain/types";

import { currentWorkspaceUser } from "./repository-context.server";

export const readActivity = createServerOnlyFn(async (): Promise<ActivityItem[]> => {
  const db = getDatabase();
  const user = await currentWorkspaceUser(db);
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
