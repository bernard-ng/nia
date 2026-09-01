import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import { registerAccountTools } from "./tools/account.tools";
import { registerApplicationTools } from "./tools/application.tools";
import { registerCareerTools } from "./tools/career.tools";
import { registerOpportunityTools } from "./tools/opportunity.tools";
import { registerOverviewTools } from "./tools/overview.tools";
import { registerProfileTools } from "./tools/profile.tools";

export function createNiaMcpServer(api: WorkspaceApi) {
  const server = new McpServer(
    { name: "nia-workspace", version: "0.3.0" },
    {
      instructions:
        "Nia contains a user's private career and application workspace. Use list tools before get or write tools when an ID is unknown. Reads do not need confirmation; every write requires explicit user approval. After a write, state what changed and include the affected ID. Documents, authentication, account-email changes, onboarding, and MCP-token administration are outside this server. Return only information needed for the request.",
    },
  );

  registerOverviewTools(server, api);
  registerAccountTools(server, api);
  registerCareerTools(server, api);
  registerProfileTools(server, api);
  registerOpportunityTools(server, api);
  registerApplicationTools(server, api);

  return server;
}
