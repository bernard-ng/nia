import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { entityIdSchema, paginationInputSchema } from "~/core/api/contracts";
import type { McpApi } from "~/core/mcp/mcp.server";
import { applicationSummarySchema } from "~/features/applications/application.contracts";
import {
  createOpportunitySchema,
  listOpportunitiesSchema,
  opportunitySchema,
  opportunityStatusSchema,
} from "~/features/opportunities/opportunity.contracts";

import {
  destructiveWriteAnnotations,
  includesQuery,
  opportunityPageSchema,
  page,
  readOnlyAnnotations,
  result,
  writeAnnotations,
} from "./toolkit.server";

const updateOpportunityToolSchema = createOpportunitySchema.extend({
  opportunityId: entityIdSchema,
});

export function registerOpportunityTools(server: McpServer, api: McpApi) {
  server.registerTool(
    "list_opportunities",
    {
      annotations: readOnlyAnnotations,
      description:
        "List saved opportunities. Use this to find opportunity IDs or review sources, deadlines, and open/closed status.",
      inputSchema: listOpportunitiesSchema,
      outputSchema: opportunityPageSchema,
      title: "List opportunities",
    },
    async ({ limit, offset, query, status }) => {
      const opportunities = (await api.opportunities.list()).filter(
        (opportunity) =>
          (!status || opportunity.status === status) &&
          includesQuery(
            [
              opportunity.title,
              opportunity.organization,
              opportunity.location,
              opportunity.description,
            ],
            query,
          ),
      );
      const paged = page(opportunities, offset, limit);
      return result(
        {
          hasMore: paged.hasMore,
          nextOffset: paged.nextOffset,
          opportunities: paged.items,
          total: paged.total,
        },
        `Found ${paged.total} matching opportunit${paged.total === 1 ? "y" : "ies"}.`,
      );
    },
  );

  server.registerTool(
    "list_eligible_opportunities",
    {
      annotations: readOnlyAnnotations,
      description:
        "List open, unexpired opportunities that do not already have an application and can be used to create one.",
      inputSchema: paginationInputSchema,
      outputSchema: opportunityPageSchema,
      title: "List eligible opportunities",
    },
    async ({ limit, offset }) => {
      const paged = page(await api.opportunities.listEligibleForApplication(), offset, limit);
      return result(
        {
          hasMore: paged.hasMore,
          nextOffset: paged.nextOffset,
          opportunities: paged.items,
          total: paged.total,
        },
        `Found ${paged.total} eligible opportunit${paged.total === 1 ? "y" : "ies"}.`,
      );
    },
  );

  server.registerTool(
    "get_opportunity",
    {
      annotations: readOnlyAnnotations,
      description: "Get one opportunity by ID and its linked application, when one exists.",
      inputSchema: z.object({ opportunityId: entityIdSchema }),
      outputSchema: z.object({
        result: z
          .object({
            application: applicationSummarySchema.nullable(),
            opportunity: opportunitySchema,
          })
          .nullable(),
      }),
      title: "Get opportunity",
    },
    async ({ opportunityId }) => {
      const opportunity = await api.opportunities.get(opportunityId);
      return result(
        { result: opportunity },
        opportunity
          ? `Loaded ${opportunity.opportunity.organization} · ${opportunity.opportunity.title}.`
          : "Opportunity not found.",
      );
    },
  );

  server.registerTool(
    "create_opportunity",
    {
      annotations: writeAnnotations,
      description: "Create an open opportunity for the authenticated user.",
      inputSchema: createOpportunitySchema,
      outputSchema: z.object({ opportunity: opportunitySchema }),
      title: "Create opportunity",
    },
    async (input) => {
      const opportunity = await api.opportunities.create(input);
      return result(
        { opportunity },
        `Created opportunity ${opportunity.organization} · ${opportunity.title} (${opportunity.id}).`,
      );
    },
  );

  server.registerTool(
    "update_opportunity",
    {
      annotations: writeAnnotations,
      description:
        "Update an opportunity's title, organization, type, language, deadline, location, and description without changing its status.",
      inputSchema: updateOpportunityToolSchema,
      outputSchema: z.object({ opportunity: opportunitySchema }),
      title: "Update opportunity",
    },
    async ({ opportunityId, ...input }) => {
      const opportunity = await api.opportunities.updateDetails({ ...input, id: opportunityId });
      return result({ opportunity }, `Updated opportunity ${opportunity.id}.`);
    },
  );

  server.registerTool(
    "update_opportunity_status",
    {
      annotations: writeAnnotations,
      description: "Set an owned opportunity to open or closed.",
      inputSchema: z.object({ opportunityId: entityIdSchema, status: opportunityStatusSchema }),
      outputSchema: z.object({ opportunity: opportunitySchema }),
      title: "Update opportunity status",
    },
    async ({ opportunityId, status }) => {
      const opportunity = await api.opportunities.setStatus({ id: opportunityId, status });
      return result({ opportunity }, `Updated opportunity ${opportunity.id} status to ${status}.`);
    },
  );

  server.registerTool(
    "delete_opportunity",
    {
      annotations: destructiveWriteAnnotations,
      description:
        "Permanently delete an owned opportunity. Opportunities linked to applications cannot be deleted.",
      inputSchema: z.object({ opportunityId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete opportunity",
    },
    async ({ opportunityId }) => {
      const deleted = await api.opportunities.delete(opportunityId);
      return result({ id: deleted.id }, `Deleted opportunity ${deleted.id}.`);
    },
  );
}
