import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { applicationSummarySchema, entityIdSchema } from "~/features/workspace/domain/contracts";
import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import { readOnlyAnnotations, result } from "./mcp-toolkit";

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

export function registerOverviewTools(server: McpServer, api: WorkspaceApi) {
  server.registerTool(
    "get_workspace_overview",
    {
      annotations: readOnlyAnnotations,
      description:
        "Summarize the authenticated user's Nia workspace counts and nearest active application deadline.",
      inputSchema: z.object({}),
      outputSchema: overviewSchema,
      title: "Get workspace overview",
    },
    async () => {
      const overview = await api.overview.get();
      return result(
        {
          counts: overview.counts,
          nextDeadline: overview.nextDeadline,
          user: { id: overview.user.id, name: overview.user.name },
        },
        `Nia workspace for ${overview.user.name}.`,
      );
    },
  );

  server.registerTool(
    "list_recent_activity",
    {
      annotations: readOnlyAnnotations,
      description: "List the authenticated user's recent workspace activity.",
      inputSchema: z.object({}),
      outputSchema: z.object({ activity: z.array(activitySchema) }),
      title: "List recent activity",
    },
    async () => {
      const activity = await api.overview.listRecentActivity();
      return result(
        { activity },
        `Found ${activity.length} recent activit${activity.length === 1 ? "y" : "ies"}.`,
      );
    },
  );
}
