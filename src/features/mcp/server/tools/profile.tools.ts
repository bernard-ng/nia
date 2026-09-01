import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  entityIdSchema,
  paginationInputSchema,
  profileExperienceLinkSchema,
  profileInputSchema,
  profileItemLinkSchema,
} from "~/features/workspace/domain/contracts";
import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import {
  destructiveWriteAnnotations,
  includesQuery,
  page,
  profileDetailSchema,
  profilePageSchema,
  projectProfile,
  readOnlyAnnotations,
  result,
  writeAnnotations,
} from "./mcp-toolkit";

const listProfilesInputSchema = paginationInputSchema.extend({
  query: z.string().trim().max(120).default(""),
});
const updateProfileToolSchema = profileInputSchema.safeExtend({ profileId: entityIdSchema });
const profileResultSchema = z.object({ profile: profileDetailSchema });

function requireProfile<T>(profile: T | null): T {
  if (!profile) throw new Error("Profile could not be reloaded");
  return profile;
}

export function registerProfileTools(server: McpServer, api: WorkspaceApi) {
  server.registerTool(
    "list_profiles",
    {
      annotations: readOnlyAnnotations,
      description:
        "List resume/profile variants without returning full contact details or individual career entries.",
      inputSchema: listProfilesInputSchema,
      outputSchema: profilePageSchema,
      title: "List profiles",
    },
    async ({ limit, offset, query }) => {
      const profiles = (await api.profiles.list()).filter((profile) =>
        includesQuery([profile.name, profile.headline, profile.summary], query),
      );
      const paged = page(
        profiles.map((profile) => ({
          completeness: profile.completeness,
          experienceCount: profile.experienceCount,
          headline: profile.headline,
          id: profile.id,
          name: profile.name,
          primaryLocale: profile.primaryLocale,
          summary: profile.summary,
          updatedAt: profile.updatedAt,
        })),
        offset,
        limit,
      );
      return result(
        {
          hasMore: paged.hasMore,
          nextOffset: paged.nextOffset,
          profiles: paged.items,
          total: paged.total,
        },
        `Found ${paged.total} matching profile${paged.total === 1 ? "" : "s"}.`,
      );
    },
  );

  server.registerTool(
    "get_profile",
    {
      annotations: readOnlyAnnotations,
      description:
        "Get one profile by ID, including contact details and selected career entries. Use only when the user requests profile or resume content.",
      inputSchema: z.object({ profileId: entityIdSchema }),
      outputSchema: z.object({ profile: profileDetailSchema.nullable() }),
      title: "Get profile",
    },
    async ({ profileId }) => {
      const profile = await api.profiles.get(profileId);
      const projected = profile ? projectProfile(profile) : null;
      return result(
        { profile: projected },
        projected ? `Loaded ${projected.name}.` : "Profile not found.",
      );
    },
  );

  server.registerTool(
    "create_profile",
    {
      annotations: writeAnnotations,
      description:
        "Create a bilingual profile variant and select which reusable account links it contains.",
      inputSchema: profileInputSchema,
      outputSchema: profileResultSchema,
      title: "Create profile",
    },
    async (input) => {
      const profile = projectProfile(requireProfile(await api.profiles.create(input)));
      return result({ profile }, `Created profile ${profile.name} (${profile.id}).`);
    },
  );

  server.registerTool(
    "update_profile",
    {
      annotations: writeAnnotations,
      description: "Update a bilingual profile variant and its selected reusable account links.",
      inputSchema: updateProfileToolSchema,
      outputSchema: profileResultSchema,
      title: "Update profile",
    },
    async ({ profileId, ...input }) => {
      const profile = projectProfile(
        requireProfile(await api.profiles.update({ ...input, id: profileId })),
      );
      return result({ profile }, `Updated profile ${profile.name} (${profile.id}).`);
    },
  );

  server.registerTool(
    "delete_profile",
    {
      annotations: destructiveWriteAnnotations,
      description: "Permanently delete an owned profile variant.",
      inputSchema: z.object({ profileId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete profile",
    },
    async ({ profileId }) => {
      const deleted = await api.profiles.delete(profileId);
      return result({ id: deleted.id }, `Deleted profile ${deleted.id}.`);
    },
  );

  for (const tool of [
    {
      action: api.profiles.attachExperience,
      description: "Attach an owned reusable career experience to an owned profile.",
      name: "attach_profile_experience",
      schema: profileExperienceLinkSchema,
      title: "Attach profile experience",
    },
    {
      action: api.profiles.detachExperience,
      description: "Detach a career experience from a profile without deleting the career record.",
      name: "detach_profile_experience",
      schema: profileExperienceLinkSchema,
      title: "Detach profile experience",
    },
  ] as const) {
    server.registerTool(
      tool.name,
      {
        annotations: writeAnnotations,
        description: tool.description,
        inputSchema: tool.schema,
        outputSchema: profileResultSchema,
        title: tool.title,
      },
      async (input) => {
        const profile = projectProfile(requireProfile(await tool.action(input)));
        return result({ profile }, `${tool.title} completed for profile ${profile.id}.`);
      },
    );
  }

  for (const tool of [
    {
      action: api.profiles.attachItem,
      description: "Attach an owned reusable career item to an owned profile.",
      name: "attach_profile_item",
      schema: profileItemLinkSchema,
      title: "Attach profile item",
    },
    {
      action: api.profiles.detachItem,
      description: "Detach a career item from a profile without deleting the career record.",
      name: "detach_profile_item",
      schema: profileItemLinkSchema,
      title: "Detach profile item",
    },
  ] as const) {
    server.registerTool(
      tool.name,
      {
        annotations: writeAnnotations,
        description: tool.description,
        inputSchema: tool.schema,
        outputSchema: profileResultSchema,
        title: tool.title,
      },
      async (input) => {
        const profile = projectProfile(requireProfile(await tool.action(input)));
        return result({ profile }, `${tool.title} completed for profile ${profile.id}.`);
      },
    );
  }
}
