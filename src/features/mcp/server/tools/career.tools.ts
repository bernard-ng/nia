import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  careerExperienceInputSchema,
  careerItemInputSchema,
  entityIdSchema,
} from "~/features/workspace/domain/contracts";
import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import {
  careerLibrarySchema,
  destructiveWriteAnnotations,
  readOnlyAnnotations,
  result,
  writeAnnotations,
} from "./mcp-toolkit";

const entryResultSchema = z.object({ entry: z.object({ id: entityIdSchema }) });
const updateCareerExperienceToolSchema = careerExperienceInputSchema.safeExtend({
  experienceId: entityIdSchema,
});
const updateCareerItemToolSchema = careerItemInputSchema.safeExtend({ itemId: entityIdSchema });

export function registerCareerTools(server: McpServer, api: WorkspaceApi) {
  server.registerTool(
    "list_career_library",
    {
      annotations: readOnlyAnnotations,
      description:
        "List reusable career experiences and items, including education, skills, projects, certifications, and related facts.",
      inputSchema: z.object({}),
      outputSchema: careerLibrarySchema,
      title: "List career library",
    },
    async () => {
      const library = await api.career.list();
      return result(
        library,
        `Found ${library.experiences.length} experiences and ${library.items.length} career items.`,
      );
    },
  );

  server.registerTool(
    "create_career_experience",
    {
      annotations: writeAnnotations,
      description: "Create a reusable work or professional experience in the career library.",
      inputSchema: careerExperienceInputSchema,
      outputSchema: entryResultSchema,
      title: "Create career experience",
    },
    async (input) => {
      const entry = await api.career.experiences.create(input);
      return result({ entry }, `Created career experience ${entry.id}.`);
    },
  );

  server.registerTool(
    "update_career_experience",
    {
      annotations: writeAnnotations,
      description:
        "Update an owned reusable career experience. Changes appear in every linked profile.",
      inputSchema: updateCareerExperienceToolSchema,
      outputSchema: entryResultSchema,
      title: "Update career experience",
    },
    async ({ experienceId, ...value }) => {
      const entry = await api.career.experiences.update({ id: experienceId, value });
      return result({ entry }, `Updated career experience ${entry.id}.`);
    },
  );

  server.registerTool(
    "delete_career_experience",
    {
      annotations: destructiveWriteAnnotations,
      description:
        "Permanently delete an owned career experience and remove it from linked profiles.",
      inputSchema: z.object({ experienceId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete career experience",
    },
    async ({ experienceId }) => {
      const deleted = await api.career.experiences.delete(experienceId);
      return result({ id: deleted.id }, `Deleted career experience ${deleted.id}.`);
    },
  );

  server.registerTool(
    "create_career_item",
    {
      annotations: writeAnnotations,
      description:
        "Create a reusable education, skill, certification, project, course, publication, or other career item.",
      inputSchema: careerItemInputSchema,
      outputSchema: entryResultSchema,
      title: "Create career item",
    },
    async (input) => {
      const entry = await api.career.items.create(input);
      return result({ entry }, `Created ${input.kind} career item ${entry.id}.`);
    },
  );

  server.registerTool(
    "update_career_item",
    {
      annotations: writeAnnotations,
      description: "Update an owned reusable career item. Changes appear in every linked profile.",
      inputSchema: updateCareerItemToolSchema,
      outputSchema: entryResultSchema,
      title: "Update career item",
    },
    async ({ itemId, ...value }) => {
      const entry = await api.career.items.update({ id: itemId, value });
      return result({ entry }, `Updated career item ${entry.id}.`);
    },
  );

  server.registerTool(
    "delete_career_item",
    {
      annotations: destructiveWriteAnnotations,
      description: "Permanently delete an owned career item and remove it from linked profiles.",
      inputSchema: z.object({ itemId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete career item",
    },
    async ({ itemId }) => {
      const deleted = await api.career.items.delete(itemId);
      return result({ id: deleted.id }, `Deleted career item ${deleted.id}.`);
    },
  );
}
