import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { entityIdSchema } from "~/core/api/contracts";
import type { McpApi } from "~/core/mcp/mcp.server";
import { applicationSummarySchema } from "~/features/applications/application.contracts";

import { readOnlyAnnotations, result } from "./toolkit.server";

const overviewSchema = z.object({
  counts: z.object({
    activeApplications: z.number().int().nonnegative(),
    applications: z.number().int().nonnegative(),
    openOpportunities: z.number().int().nonnegative(),
    opportunities: z.number().int().nonnegative(),
    profiles: z.number().int().nonnegative(),
  }),
  nextDeadline: applicationSummarySchema.nullable(),
  user: z.object({ id: entityIdSchema, name: z.string() }),
});

const activitySchema = z.object({
  detail: z.string(),
  id: entityIdSchema,
  timestamp: z.string(),
  title: z.string(),
  tone: z.enum(["blue", "green", "amber", "violet"]),
});

export function registerDashboardTools(server: McpServer, api: McpApi) {
  server.registerTool(
    "get_dashboard",
    {
      annotations: readOnlyAnnotations,
      description: "Summarize the user's Nia counts and nearest active application deadline.",
      inputSchema: z.object({}),
      outputSchema: overviewSchema,
      title: "Get dashboard",
    },
    async () => {
      const overview = await api.dashboard.get();
      return result(
        {
          counts: overview.counts,
          nextDeadline: overview.nextDeadline,
          user: { id: overview.user.id, name: overview.user.name },
        },
        `Nia dashboard for ${overview.user.name}.`,
      );
    },
  );

  server.registerTool(
    "list_recent_activity",
    {
      annotations: readOnlyAnnotations,
      description: "List the user's recent Nia activity.",
      inputSchema: z.object({}),
      outputSchema: z.object({ activity: z.array(activitySchema) }),
      title: "List recent activity",
    },
    async () => {
      const activity = await api.dashboard.listRecentActivity();
      return result(
        { activity },
        `Found ${activity.length} recent activit${activity.length === 1 ? "y" : "ies"}.`,
      );
    },
  );
}
