import { afterEach, describe, expect, test } from "bun:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import type { McpWorkspaceReader } from "./mcp-workspace-reader.server";
import { createNiaMcpServer } from "./nia-mcp-server";

const APPLICATION_ID = "00000000-0000-4000-8000-000000000001";
const OPPORTUNITY_ID = "00000000-0000-4000-8000-000000000002";
const PROFILE_ID = "00000000-0000-4000-8000-000000000003";
const REQUIREMENT_ID = "00000000-0000-4000-8000-000000000005";
const EXPERIENCE_ID = "00000000-0000-4000-8000-000000000006";
const ITEM_ID = "00000000-0000-4000-8000-000000000007";
const LINK_ID = "00000000-0000-4000-8000-000000000008";
const USER_ID = "00000000-0000-4000-8000-000000000009";

const application = {
  accent: "#5e6ad2",
  completedRequirements: 1,
  deadline: "2026-09-30",
  id: APPLICATION_ID,
  locale: "en" as const,
  nextAction: "Submit references",
  opportunityId: OPPORTUNITY_ID,
  organization: "Example University",
  priority: "high" as const,
  profileId: PROFILE_ID,
  profileName: "Academic profile",
  requirementCount: 2,
  status: "preparing" as const,
  title: "Research fellowship",
  type: "fellowship" as const,
};

const opportunity = {
  deadline: "2026-09-30",
  description: "A funded research fellowship.",
  id: OPPORTUNITY_ID,
  location: "Remote",
  organization: "Example University",
  sourceLocale: "en" as const,
  status: "open" as const,
  title: "Research fellowship",
  type: "fellowship" as const,
};

const profileSummary = {
  completeness: 92,
  experienceCount: 1,
  fullName: "Ada Example",
  headline: "Researcher",
  id: PROFILE_ID,
  name: "Academic profile",
  physicalAddress: "Lubumbashi, DRC",
  primaryLocale: "en" as const,
  summary: "Researcher focused on public-interest technology.",
  updatedAt: "2026-08-31T10:00:00.000Z",
};

function createReader(): McpWorkspaceReader {
  const detail = {
    ...application,
    notes: "Prepare the research statement.",
    requirements: [
      {
        complete: true,
        detail: "Upload the signed form.",
        id: REQUIREMENT_ID,
        title: "Application form",
        warning: undefined,
      },
    ],
    timeline: [
      {
        date: "Aug 31, 2026",
        detail: "Application language set to English",
        id: `application-${APPLICATION_ID}`,
        title: "Application created",
      },
    ],
  };
  const profile = {
    availableExperience: [{ id: "private-unselected-experience" }],
    availableItems: [{ id: "private-unselected-item" }],
    completeness: 92,
    content: {
      en: { headline: "Researcher", name: "Academic profile", summary: "English summary" },
      fr: { headline: "Chercheuse", name: "Profil académique", summary: "Résumé français" },
    },
    experience: [
      {
        current: true,
        employmentType: "Full-time",
        en: {
          status: "Reviewed" as const,
          summary: "Built research systems.",
          title: "Researcher",
        },
        endDate: "",
        fr: { status: "Draft" as const, summary: "", title: "Chercheuse" },
        id: EXPERIENCE_ID,
        location: "Lubumbashi",
        locationType: "Hybrid",
        organization: "Example Lab",
        period: "2024 – Present",
        skills: ["Research"],
        startDate: "2024-01-01",
      },
    ],
    id: PROFILE_ID,
    identity: {
      email: "ada@example.com",
      fullName: "Ada Example",
      links: [{ id: LINK_ID, label: "Portfolio", url: "https://example.com" }],
      phoneNumber: "+243 000 000 000",
      physicalAddress: "Lubumbashi, DRC",
    },
    items: [
      {
        associatedWith: "",
        cause: "",
        contributors: [],
        credentialId: "",
        current: false,
        en: { description: "MSc programme", details: "", subtitle: "", title: "MSc" },
        endDate: "2023-06-01",
        fr: { description: "Programme de master", details: "", subtitle: "", title: "Master" },
        id: ITEM_ID,
        kind: "education" as const,
        mediaUrls: [],
        organization: "Example University",
        proficiency: "",
        score: "",
        skills: ["Research"],
        startDate: "2021-09-01",
        url: "https://example.edu",
      },
    ],
    name: "Academic profile",
    primaryLocale: "en" as const,
    updatedAt: "2026-08-31T10:00:00.000Z",
  };

  return {
    createApplication: async () => detail,
    createOpportunity: async (input) => ({ ...opportunity, ...input, status: "open" as const }),
    getApplication: async (id: string) => (id === APPLICATION_ID ? detail : null),
    getOpportunity: async (id: string) =>
      id === OPPORTUNITY_ID ? { application, opportunity } : null,
    getProfile: async (id: string) => (id === PROFILE_ID ? profile : null),
    getWorkspaceOverview: async () => ({
      counts: {
        activeApplications: 1,
        applications: 1,
        openOpportunities: 1,
        opportunities: 1,
        profiles: 1,
      },
      nextDeadline: application,
      user: { id: USER_ID, name: "Ada Example" },
    }),
    listApplications: async () => [application],
    listOpportunities: async () => [opportunity],
    listProfiles: async () => [profileSummary],
    setRequirementCompleted: async ({ completed }) => ({
      ...detail,
      completedRequirements: completed ? 1 : 0,
      requirements: detail.requirements.map((requirement) => ({
        ...requirement,
        complete: completed,
      })),
    }),
    updateApplicationStatus: async ({ status }) => ({ ...detail, status }),
  } as McpWorkspaceReader;
}

const activeConnections: Array<{ client: Client; server: ReturnType<typeof createNiaMcpServer> }> =
  [];

async function connect() {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createNiaMcpServer(createReader());
  const client = new Client({ name: "nia-mcp-test", version: "1.0.0" });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  activeConnections.push({ client, server });
  return client;
}

afterEach(async () => {
  await Promise.all(
    activeConnections.splice(0).map(async ({ client, server }) => {
      await client.close();
      await server.close();
    }),
  );
});

describe("Nia MCP server", () => {
  test("advertises reads and permission-gated writes without document tools", async () => {
    const client = await connect();
    const response = await client.listTools();

    expect(response.tools.map((tool) => tool.name)).toEqual([
      "get_workspace_overview",
      "list_applications",
      "get_application",
      "list_opportunities",
      "get_opportunity",
      "list_profiles",
      "get_profile",
      "create_opportunity",
      "create_application",
      "update_application_status",
      "set_requirement_completed",
    ]);
    for (const tool of response.tools.slice(0, 7)) {
      expect(tool.annotations).toMatchObject({
        destructiveHint: false,
        openWorldHint: false,
        readOnlyHint: true,
      });
    }
    for (const tool of response.tools.slice(7)) {
      expect(tool.annotations).toMatchObject({
        destructiveHint: false,
        openWorldHint: false,
        readOnlyHint: false,
      });
    }
    expect(response.tools.some((tool) => tool.name.includes("document"))).toBe(false);
  });

  test("filters and returns bounded structured application data", async () => {
    const client = await connect();
    const response = await client.callTool({
      arguments: { limit: 10, offset: 0, priority: "high", query: "references" },
      name: "list_applications",
    });

    expect(response.isError).not.toBe(true);
    expect(response.structuredContent).toEqual({
      applications: [application],
      hasMore: false,
      nextOffset: null,
      total: 1,
    });
  });

  test("returns selected profile data without unselected career-library entries", async () => {
    const client = await connect();
    const response = await client.callTool({
      arguments: { profileId: PROFILE_ID },
      name: "get_profile",
    });
    const profile = (response.structuredContent as { profile: Record<string, unknown> }).profile;

    expect(response.isError).not.toBe(true);
    expect(profile.identity).toMatchObject({ email: "ada@example.com" });
    expect(profile).not.toHaveProperty("availableExperience");
    expect(profile).not.toHaveProperty("availableItems");
  });

  test("keeps contact details out of profile list results", async () => {
    const client = await connect();
    const response = await client.callTool({ arguments: {}, name: "list_profiles" });
    const serialized = JSON.stringify(response.structuredContent);

    expect(response.isError).not.toBe(true);
    expect(serialized).not.toContain("physicalAddress");
    expect(serialized).not.toContain("Lubumbashi, DRC");
  });

  test("executes the four mutation contracts and returns affected records", async () => {
    const client = await connect();
    const createdOpportunity = await client.callTool({
      arguments: {
        deadline: "2026-10-31",
        description: "A new funded role.",
        location: "Remote",
        organization: "Example University",
        sourceLocale: "en",
        title: "New fellowship",
        type: "fellowship",
      },
      name: "create_opportunity",
    });
    const createdApplication = await client.callTool({
      arguments: {
        locale: "en",
        opportunityId: OPPORTUNITY_ID,
        priority: "high",
        profileId: PROFILE_ID,
      },
      name: "create_application",
    });
    const updatedStatus = await client.callTool({
      arguments: { applicationId: APPLICATION_ID, status: "submitted" },
      name: "update_application_status",
    });
    const completedRequirement = await client.callTool({
      arguments: {
        applicationId: APPLICATION_ID,
        completed: false,
        requirementId: REQUIREMENT_ID,
      },
      name: "set_requirement_completed",
    });

    expect(createdOpportunity.isError).not.toBe(true);
    expect(createdOpportunity.structuredContent).toMatchObject({
      opportunity: { status: "open", title: "New fellowship" },
    });
    expect(createdApplication.structuredContent).toMatchObject({
      application: { id: APPLICATION_ID, status: "preparing" },
    });
    expect(updatedStatus.structuredContent).toMatchObject({
      application: { id: APPLICATION_ID, status: "submitted" },
    });
    expect(completedRequirement.structuredContent).toMatchObject({
      application: {
        id: APPLICATION_ID,
        requirements: [{ complete: false, id: REQUIREMENT_ID }],
      },
    });
  });

  test("rejects invalid tool inputs before calling a reader", async () => {
    const client = await connect();
    const response = await client.callTool({
      arguments: { applicationId: "not-a-uuid" },
      name: "get_application",
    });

    expect(response.isError).toBe(true);
  });
});
