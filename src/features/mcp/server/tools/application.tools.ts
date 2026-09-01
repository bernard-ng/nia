import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  applicationDetailSchema,
  applicationStatusSchema,
  createApplicationSchema,
  createRequirementSchema,
  deleteRequirementSchema,
  entityIdSchema,
  listApplicationsSchema,
  setRequirementCompletedSchema,
  updateApplicationDetailsSchema,
} from "~/features/workspace/domain/contracts";
import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import {
  applicationPageSchema,
  applicationResultSchema,
  destructiveWriteAnnotations,
  includesQuery,
  page,
  readOnlyAnnotations,
  result,
  writeAnnotations,
} from "./mcp-toolkit";

const updateApplicationToolSchema = updateApplicationDetailsSchema
  .omit({ id: true })
  .extend({ applicationId: entityIdSchema });

export function registerApplicationTools(server: McpServer, api: WorkspaceApi) {
  server.registerTool(
    "list_applications",
    {
      annotations: readOnlyAnnotations,
      description:
        "List application summaries. Use this to find application IDs or review status, priority, deadlines, and requirement progress.",
      inputSchema: listApplicationsSchema,
      outputSchema: applicationPageSchema,
      title: "List applications",
    },
    async ({ limit, offset, priority, query, status }) => {
      const applications = (await api.applications.list()).filter(
        (application) =>
          (!status || application.status === status) &&
          (!priority || application.priority === priority) &&
          includesQuery(
            [application.title, application.organization, application.nextAction],
            query,
          ),
      );
      const paged = page(applications, offset, limit);
      return result(
        {
          applications: paged.items,
          hasMore: paged.hasMore,
          nextOffset: paged.nextOffset,
          total: paged.total,
        },
        `Found ${paged.total} matching application${paged.total === 1 ? "" : "s"}.`,
      );
    },
  );

  server.registerTool(
    "get_application",
    {
      annotations: readOnlyAnnotations,
      description:
        "Get one application by ID, including its notes, requirements, and status timeline.",
      inputSchema: z.object({ applicationId: entityIdSchema }),
      outputSchema: z.object({ application: applicationDetailSchema.nullable() }),
      title: "Get application",
    },
    async ({ applicationId }) => {
      const application = await api.applications.get(applicationId);
      return result(
        { application },
        application
          ? `Loaded ${application.organization} · ${application.title}.`
          : "Application not found.",
      );
    },
  );

  server.registerTool(
    "create_application",
    {
      annotations: writeAnnotations,
      description: "Create an application from an existing eligible opportunity and profile.",
      inputSchema: createApplicationSchema,
      outputSchema: applicationResultSchema,
      title: "Create application",
    },
    async (input) => {
      const application = await api.applications.create(input);
      return result(
        { application },
        `Created application ${application.organization} · ${application.title} (${application.id}).`,
      );
    },
  );

  server.registerTool(
    "update_application",
    {
      annotations: writeAnnotations,
      description:
        "Update an application's selected profile, language, priority, next action, and notes without changing its workflow status.",
      inputSchema: updateApplicationToolSchema,
      outputSchema: applicationResultSchema,
      title: "Update application",
    },
    async ({ applicationId, ...input }) => {
      const application = await api.applications.updateDetails({ ...input, id: applicationId });
      return result({ application }, `Updated application ${application.id}.`);
    },
  );

  server.registerTool(
    "update_application_status",
    {
      annotations: writeAnnotations,
      description: "Set an application's workflow status and append status history.",
      inputSchema: z.object({ applicationId: entityIdSchema, status: applicationStatusSchema }),
      outputSchema: applicationResultSchema,
      title: "Update application status",
    },
    async ({ applicationId, status }) => {
      const application = await api.applications.setStatus({ id: applicationId, status });
      return result(
        { application },
        `Updated application ${application.id} status to ${application.status}.`,
      );
    },
  );

  server.registerTool(
    "delete_application",
    {
      annotations: destructiveWriteAnnotations,
      description: "Permanently delete an owned application and its requirements and history.",
      inputSchema: z.object({ applicationId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete application",
    },
    async ({ applicationId }) => {
      const deleted = await api.applications.delete(applicationId);
      return result({ id: deleted.id }, `Deleted application ${deleted.id}.`);
    },
  );

  server.registerTool(
    "create_requirement",
    {
      annotations: writeAnnotations,
      description: "Create a new requirement on an owned application.",
      inputSchema: createRequirementSchema,
      outputSchema: applicationResultSchema,
      title: "Create requirement",
    },
    async (input) => {
      const application = await api.applications.requirements.create(input);
      return result({ application }, `Created a requirement on application ${application.id}.`);
    },
  );

  server.registerTool(
    "set_requirement_completed",
    {
      annotations: writeAnnotations,
      description: "Mark one requirement on an owned application complete or incomplete.",
      inputSchema: setRequirementCompletedSchema,
      outputSchema: applicationResultSchema,
      title: "Set requirement completion",
    },
    async (input) => {
      const application = await api.applications.requirements.setCompleted(input);
      return result(
        { application },
        `Marked requirement ${input.requirementId} ${input.completed ? "complete" : "incomplete"} on application ${application.id}.`,
      );
    },
  );

  server.registerTool(
    "delete_requirement",
    {
      annotations: destructiveWriteAnnotations,
      description: "Permanently delete one requirement from an owned application.",
      inputSchema: deleteRequirementSchema,
      outputSchema: applicationResultSchema,
      title: "Delete requirement",
    },
    async (input) => {
      const application = await api.applications.requirements.delete(input);
      return result({ application }, `Deleted requirement ${input.requirementId}.`);
    },
  );
}
