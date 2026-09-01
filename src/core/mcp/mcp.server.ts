import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { createMcpActor } from "~/core/api/actor.server";
import { createApi } from "~/core/api/api.server";
import { registerAccountTools } from "~/core/mcp/tools/account-tools.server";
import { registerApplicationTools } from "~/core/mcp/tools/application-tools.server";
import { registerCareerTools } from "~/core/mcp/tools/career-tools.server";
import { registerDashboardTools } from "~/core/mcp/tools/dashboard-tools.server";
import { registerOpportunityTools } from "~/core/mcp/tools/opportunity-tools.server";
import { registerProfileTools } from "~/core/mcp/tools/profile-tools.server";

export function createMcp(input: { scopes: string[]; tokenId: string; userId: string }) {
  const api = createApi(createMcpActor(input));
  return {
    account: {
      get: api.account.get,
      links: api.account.links,
      updateContact: api.account.updateContact,
    },
    applications: api.applications,
    career: api.career,
    dashboard: api.dashboard,
    opportunities: api.opportunities,
    profiles: api.profiles,
  };
}

export type McpApi = ReturnType<typeof createMcp>;

export function createMcpServer(api: McpApi) {
  const server = new McpServer(
    { name: "Nia Workspace", version: "0.4.0" },
    {
      instructions:
        "Nia manages a user's private career profiles, opportunities, and applications. Use list tools before get or write tools when an ID is unknown. Reads do not need confirmation; every write requires explicit user approval. After a write, state what changed and include the affected ID. Documents, authentication, account-email changes, onboarding, and MCP-token administration are outside this server. Return only information needed for the request.",
    },
  );

  registerDashboardTools(server, api);
  registerAccountTools(server, api);
  registerCareerTools(server, api);
  registerProfileTools(server, api);
  registerOpportunityTools(server, api);
  registerApplicationTools(server, api);

  return server;
}
