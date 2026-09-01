import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { McpWorkspaceReader } from "./mcp-workspace-reader.server";

const applicationStatusSchema = z.enum([
  "preparing",
  "submitted",
  "under_review",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "accepted",
]);
const applicationPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
const opportunityTypeSchema = z.enum([
  "job",
  "university",
  "scholarship",
  "fellowship",
  "grant",
  "conference",
  "programme",
]);
const localeSchema = z.enum(["en", "fr"]);
const paginationInputSchema = {
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).max(10_000).default(0),
};
const readOnlyAnnotations = {
  destructiveHint: false,
  openWorldHint: false,
  readOnlyHint: true,
} as const;
const writeAnnotations = {
  destructiveHint: false,
  openWorldHint: false,
  readOnlyHint: false,
} as const;

const applicationSummarySchema = z.object({
  accent: z.string(),
  completedRequirements: z.number().int().nonnegative(),
  deadline: z.string().nullable(),
  id: z.uuid(),
  locale: localeSchema,
  nextAction: z.string(),
  opportunityId: z.uuid(),
  organization: z.string(),
  priority: applicationPrioritySchema,
  profileId: z.uuid().nullable(),
  profileName: z.string().nullable(),
  requirementCount: z.number().int().nonnegative(),
  status: applicationStatusSchema,
  title: z.string(),
  type: opportunityTypeSchema,
});

const applicationDetailSchema = applicationSummarySchema.extend({
  notes: z.string(),
  requirements: z.array(
    z.object({
      complete: z.boolean(),
      detail: z.string(),
      id: z.uuid(),
      title: z.string(),
      warning: z.string().optional(),
    }),
  ),
  timeline: z.array(
    z.object({ date: z.string(), detail: z.string(), id: z.string(), title: z.string() }),
  ),
});

const opportunitySchema = z.object({
  deadline: z.string(),
  description: z.string(),
  id: z.uuid(),
  location: z.string(),
  organization: z.string(),
  sourceLocale: localeSchema,
  status: z.enum(["open", "closed"]),
  title: z.string(),
  type: opportunityTypeSchema,
});

const profileSummarySchema = z.object({
  completeness: z.number().int(),
  experienceCount: z.number().int().nonnegative(),
  headline: z.string(),
  id: z.uuid(),
  name: z.string(),
  primaryLocale: localeSchema,
  summary: z.string(),
  updatedAt: z.string(),
});

const localizedProfileContentSchema = z.object({
  headline: z.string(),
  name: z.string(),
  summary: z.string(),
});
const localizedExperienceContentSchema = z.object({
  status: z.enum(["Reviewed", "Draft"]),
  summary: z.string(),
  title: z.string(),
});
const localizedItemContentSchema = z.object({
  description: z.string(),
  details: z.string(),
  subtitle: z.string(),
  title: z.string(),
});
const profileDetailSchema = z.object({
  completeness: z.number().int(),
  content: z.object({ en: localizedProfileContentSchema, fr: localizedProfileContentSchema }),
  experience: z.array(
    z.object({
      current: z.boolean(),
      employmentType: z.string(),
      en: localizedExperienceContentSchema,
      endDate: z.string(),
      fr: localizedExperienceContentSchema,
      id: z.uuid(),
      location: z.string(),
      locationType: z.string(),
      organization: z.string(),
      period: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
    }),
  ),
  id: z.uuid(),
  identity: z.object({
    email: z.email(),
    fullName: z.string(),
    links: z.array(z.object({ id: z.uuid(), label: z.string(), url: z.url() })),
    phoneNumber: z.string(),
    physicalAddress: z.string(),
  }),
  items: z.array(
    z.object({
      current: z.boolean(),
      en: localizedItemContentSchema,
      endDate: z.string(),
      fr: localizedItemContentSchema,
      id: z.uuid(),
      kind: z.string(),
      organization: z.string(),
      skills: z.array(z.string()),
      startDate: z.string(),
      url: z.string(),
    }),
  ),
  name: z.string(),
  primaryLocale: localeSchema,
  updatedAt: z.string(),
});

type ProfileDetail = NonNullable<Awaited<ReturnType<McpWorkspaceReader["getProfile"]>>>;

function projectProfile(profile: ProfileDetail) {
  return {
    completeness: profile.completeness,
    content: profile.content,
    experience: profile.experience,
    id: profile.id,
    identity: profile.identity,
    items: profile.items.map((item) => ({
      current: item.current,
      en: item.en,
      endDate: item.endDate,
      fr: item.fr,
      id: item.id,
      kind: item.kind,
      organization: item.organization,
      skills: item.skills,
      startDate: item.startDate,
      url: item.url,
    })),
    name: profile.name,
    primaryLocale: profile.primaryLocale,
    updatedAt: profile.updatedAt,
  };
}

function includesQuery(values: Array<string | null | undefined>, query: string) {
  if (!query) return true;
  const normalized = query.toLocaleLowerCase();
  return values.some((value) => value?.toLocaleLowerCase().includes(normalized));
}

function page<T>(items: T[], offset: number, limit: number) {
  const values = items.slice(offset, offset + limit);
  return {
    hasMore: offset + values.length < items.length,
    items: values,
    nextOffset: offset + values.length < items.length ? offset + values.length : null,
    total: items.length,
  };
}

function result(structuredContent: Record<string, unknown>, text: string) {
  return { content: [{ text, type: "text" as const }], structuredContent };
}

export function createNiaMcpServer(reader: McpWorkspaceReader) {
  const server = new McpServer(
    { name: "nia-workspace", version: "0.2.0" },
    {
      instructions:
        "Nia contains a user's private career and application workspace. Use list tools before get or write tools when an ID is unknown. Read tools do not need confirmation; write tools require the client's explicit user approval. After a write, state what changed and include the affected ID. Documents are outside this server's scope. Return only information needed for the user's request, and do not expose personal profile details unless asked.",
    },
  );

  server.registerTool(
    "get_workspace_overview",
    {
      annotations: readOnlyAnnotations,
      description:
        "Summarize the authenticated user's Nia workspace counts and nearest active application deadline.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        counts: z.object({
          activeApplications: z.number().int().nonnegative(),
          applications: z.number().int().nonnegative(),
          openOpportunities: z.number().int().nonnegative(),
          opportunities: z.number().int().nonnegative(),
          profiles: z.number().int().nonnegative(),
        }),
        nextDeadline: applicationSummarySchema.nullable(),
        user: z.object({ id: z.uuid(), name: z.string() }),
      }),
      title: "Get workspace overview",
    },
    async () => {
      const overview = await reader.getWorkspaceOverview();
      return result(overview, `Nia workspace for ${overview.user.name}.`);
    },
  );

  server.registerTool(
    "list_applications",
    {
      annotations: readOnlyAnnotations,
      description:
        "List application summaries. Use this to find application IDs or review status, priority, deadlines, and requirement progress.",
      inputSchema: z.object({
        ...paginationInputSchema,
        priority: applicationPrioritySchema.optional(),
        query: z.string().trim().max(120).default(""),
        status: applicationStatusSchema.optional(),
      }),
      outputSchema: z.object({
        applications: z.array(applicationSummarySchema),
        hasMore: z.boolean(),
        nextOffset: z.number().int().nullable(),
        total: z.number().int().nonnegative(),
      }),
      title: "List applications",
    },
    async ({ limit, offset, priority, query, status }) => {
      const applications = (await reader.listApplications()).filter(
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
      inputSchema: z.object({ applicationId: z.uuid() }),
      outputSchema: z.object({ application: applicationDetailSchema.nullable() }),
      title: "Get application",
    },
    async ({ applicationId }) => {
      const application = await reader.getApplication(applicationId);
      return result(
        { application },
        application
          ? `Loaded ${application.organization} · ${application.title}.`
          : "Application not found.",
      );
    },
  );

  server.registerTool(
    "list_opportunities",
    {
      annotations: readOnlyAnnotations,
      description:
        "List saved opportunities. Use this to find opportunity IDs or review sources, deadlines, and open/closed status.",
      inputSchema: z.object({
        ...paginationInputSchema,
        query: z.string().trim().max(120).default(""),
        status: z.enum(["open", "closed"]).optional(),
      }),
      outputSchema: z.object({
        hasMore: z.boolean(),
        nextOffset: z.number().int().nullable(),
        opportunities: z.array(opportunitySchema),
        total: z.number().int().nonnegative(),
      }),
      title: "List opportunities",
    },
    async ({ limit, offset, query, status }) => {
      const opportunities = (await reader.listOpportunities()).filter(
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
    "get_opportunity",
    {
      annotations: readOnlyAnnotations,
      description: "Get one opportunity by ID and its linked application, when one exists.",
      inputSchema: z.object({ opportunityId: z.uuid() }),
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
      const opportunity = await reader.getOpportunity(opportunityId);
      return result(
        { result: opportunity },
        opportunity
          ? `Loaded ${opportunity.opportunity.organization} · ${opportunity.opportunity.title}.`
          : "Opportunity not found.",
      );
    },
  );

  server.registerTool(
    "list_profiles",
    {
      annotations: readOnlyAnnotations,
      description:
        "List resume/profile variants without returning full contact details or individual career entries.",
      inputSchema: z.object({
        ...paginationInputSchema,
        query: z.string().trim().max(120).default(""),
      }),
      outputSchema: z.object({
        hasMore: z.boolean(),
        nextOffset: z.number().int().nullable(),
        profiles: z.array(profileSummarySchema),
        total: z.number().int().nonnegative(),
      }),
      title: "List profiles",
    },
    async ({ limit, offset, query }) => {
      const profiles = (await reader.listProfiles()).filter((profile) =>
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
      inputSchema: z.object({ profileId: z.uuid() }),
      outputSchema: z.object({ profile: profileDetailSchema.nullable() }),
      title: "Get profile",
    },
    async ({ profileId }) => {
      const profile = await reader.getProfile(profileId);
      const projected = profile ? projectProfile(profile) : null;
      return result(
        { profile: projected },
        projected ? `Loaded ${projected.name}.` : "Profile not found.",
      );
    },
  );

  server.registerTool(
    "create_opportunity",
    {
      annotations: writeAnnotations,
      description:
        "Create an open opportunity in the authenticated user's workspace. This changes workspace state and requires user approval.",
      inputSchema: z.object({
        deadline: z.iso.date(),
        description: z.string().trim().min(2).max(10_000),
        location: z.string().trim().min(2).max(120),
        organization: z.string().trim().min(2).max(120),
        sourceLocale: localeSchema,
        title: z.string().trim().min(2).max(120),
        type: opportunityTypeSchema,
      }),
      outputSchema: z.object({ opportunity: opportunitySchema }),
      title: "Create opportunity",
    },
    async (input) => {
      const opportunity = await reader.createOpportunity(input);
      return result(
        { opportunity },
        `Created opportunity ${opportunity.organization} · ${opportunity.title} (${opportunity.id}).`,
      );
    },
  );

  server.registerTool(
    "create_application",
    {
      annotations: writeAnnotations,
      description:
        "Create an application from an existing open opportunity and selected profile. This changes workspace state and requires user approval.",
      inputSchema: z.object({
        locale: localeSchema,
        opportunityId: z.uuid(),
        priority: applicationPrioritySchema,
        profileId: z.uuid(),
      }),
      outputSchema: z.object({ application: applicationDetailSchema }),
      title: "Create application",
    },
    async (input) => {
      const application = await reader.createApplication(input);
      return result(
        { application },
        `Created application ${application.organization} · ${application.title} (${application.id}).`,
      );
    },
  );

  server.registerTool(
    "update_application_status",
    {
      annotations: writeAnnotations,
      description:
        "Set an application's workflow status and append status history. This changes workspace state and requires user approval.",
      inputSchema: z.object({ applicationId: z.uuid(), status: applicationStatusSchema }),
      outputSchema: z.object({ application: applicationDetailSchema }),
      title: "Update application status",
    },
    async ({ applicationId, status }) => {
      const application = await reader.updateApplicationStatus({ id: applicationId, status });
      return result(
        { application },
        `Updated application ${application.id} status to ${application.status}.`,
      );
    },
  );

  server.registerTool(
    "set_requirement_completed",
    {
      annotations: writeAnnotations,
      description:
        "Mark one requirement on an owned application complete or incomplete. This changes workspace state and requires user approval.",
      inputSchema: z.object({
        applicationId: z.uuid(),
        completed: z.boolean(),
        requirementId: z.uuid(),
      }),
      outputSchema: z.object({ application: applicationDetailSchema }),
      title: "Set requirement completion",
    },
    async (input) => {
      const application = await reader.setRequirementCompleted(input);
      return result(
        { application },
        `Marked requirement ${input.requirementId} ${input.completed ? "complete" : "incomplete"} on application ${application.id}.`,
      );
    },
  );

  return server;
}
