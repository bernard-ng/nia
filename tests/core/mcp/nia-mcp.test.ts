import { afterEach, describe, expect, test } from "bun:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import type { Api } from "~/core/api/api.server";
import { createMcp, createMcpServer } from "~/core/mcp/mcp.server";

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

function createApi(): Api {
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
    account: {
      get: async () => ({
        email: "ada@example.com",
        image: null,
        name: "Ada Example",
        phoneNumber: "+243 000 000 000",
        physicalAddress: "Lubumbashi, DRC",
      }),
      links: {
        create: async (input: { label: string; url: string }) => ({ id: LINK_ID, ...input }),
        delete: async () => ({ id: LINK_ID }),
        list: async () => [{ id: LINK_ID, label: "Portfolio", url: "https://example.com" }],
        update: async (input: { id: string; label: string; url: string }) => input,
      },
      updateContact: async (input: {
        name: string;
        phoneNumber: string;
        physicalAddress: string;
      }) => ({ email: "ada@example.com", image: null, ...input }),
    },
    applications: {
      create: async () => detail,
      delete: async () => ({ id: APPLICATION_ID }),
      get: async (id: string) => (id === APPLICATION_ID ? detail : null),
      list: async () => [application],
      requirements: {
        create: async () => detail,
        delete: async () => detail,
        setCompleted: async ({ completed }: { completed: boolean }) => ({
          ...detail,
          completedRequirements: completed ? 1 : 0,
          requirements: detail.requirements.map((requirement) => ({
            ...requirement,
            complete: completed,
          })),
        }),
      },
      setStatus: async ({ status }: { status: typeof application.status }) => ({
        ...detail,
        status,
      }),
      updateDetails: async () => detail,
    },
    career: {
      experiences: {
        create: async () => ({ id: EXPERIENCE_ID }),
        delete: async () => ({ id: EXPERIENCE_ID }),
        update: async () => ({ id: EXPERIENCE_ID }),
      },
      items: {
        create: async () => ({ id: ITEM_ID }),
        delete: async () => ({ id: ITEM_ID }),
        update: async () => ({ id: ITEM_ID }),
      },
      list: async () => ({ experiences: [], items: [] }),
    },
    opportunities: {
      create: async (input: Omit<typeof opportunity, "id" | "status">) => ({
        ...opportunity,
        ...input,
        status: "open" as const,
      }),
      delete: async () => ({ id: OPPORTUNITY_ID, title: opportunity.title }),
      get: async (id: string) => (id === OPPORTUNITY_ID ? { application, opportunity } : null),
      list: async () => [opportunity],
      listEligibleForApplication: async () => [opportunity],
      setStatus: async ({ status }: { status: typeof opportunity.status }) => ({
        ...opportunity,
        status,
      }),
      updateDetails: async () => opportunity,
    },
    overview: {
      get: async () => ({
        applications: [application],
        counts: {
          activeApplications: 1,
          applications: 1,
          openOpportunities: 1,
          opportunities: 1,
          profiles: 1,
        },
        deadlines: [application],
        metrics: { active: 1, needsAction: 1, upcoming: 1, waiting: 0 },
        nextDeadline: application,
        user: { id: USER_ID, initials: "AE", name: "Ada Example" },
      }),
      listRecentActivity: async () => [],
    },
    profiles: {
      attachExperience: async () => profile,
      attachItem: async () => profile,
      create: async () => profile,
      delete: async () => ({ id: PROFILE_ID }),
      detachExperience: async () => profile,
      detachItem: async () => profile,
      get: async (id: string) => (id === PROFILE_ID ? profile : null),
      list: async () => [profileSummary],
      update: async () => profile,
    },
  } as unknown as Api;
}

const activeConnections: Array<{ client: Client; server: ReturnType<typeof createMcpServer> }> = [];

async function connect() {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createMcpServer(createApi());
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
  test("constructs a least-privilege API without excluded domains", () => {
    const api = createMcp({ scopes: ["workspace:read"], tokenId: "reader", userId: USER_ID });

    expect(Object.keys(api)).toEqual([
      "account",
      "applications",
      "career",
      "dashboard",
      "opportunities",
      "profiles",
    ]);
    expect("update" in api.account).toBeFalse();
  });

  test("advertises reads and permission-gated writes without document tools", async () => {
    const client = await connect();
    const response = await client.listTools();

    expect(response.tools.map((tool) => tool.name)).toEqual([
      "get_dashboard",
      "list_recent_activity",
      "get_account_settings",
      "list_account_links",
      "update_account_contact",
      "create_account_link",
      "update_account_link",
      "delete_account_link",
      "list_career_library",
      "create_career_experience",
      "update_career_experience",
      "delete_career_experience",
      "create_career_item",
      "update_career_item",
      "delete_career_item",
      "list_profiles",
      "get_profile",
      "create_profile",
      "update_profile",
      "delete_profile",
      "attach_profile_experience",
      "detach_profile_experience",
      "attach_profile_item",
      "detach_profile_item",
      "list_opportunities",
      "list_eligible_opportunities",
      "get_opportunity",
      "create_opportunity",
      "update_opportunity",
      "update_opportunity_status",
      "delete_opportunity",
      "list_applications",
      "get_application",
      "create_application",
      "update_application",
      "update_application_status",
      "delete_application",
      "create_requirement",
      "set_requirement_completed",
      "delete_requirement",
    ]);
    const readTools = new Set([
      "get_dashboard",
      "list_recent_activity",
      "get_account_settings",
      "list_account_links",
      "list_career_library",
      "list_profiles",
      "get_profile",
      "list_opportunities",
      "list_eligible_opportunities",
      "get_opportunity",
      "list_applications",
      "get_application",
    ]);
    const destructiveTools = new Set([
      "delete_account_link",
      "delete_career_experience",
      "delete_career_item",
      "delete_profile",
      "delete_opportunity",
      "delete_application",
      "delete_requirement",
    ]);
    for (const tool of response.tools)
      expect(tool.annotations).toMatchObject({
        destructiveHint: destructiveTools.has(tool.name),
        openWorldHint: false,
        readOnlyHint: readTools.has(tool.name),
      });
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

  test("executes every approved mutation contract with consistent resource IDs", async () => {
    const client = await connect();
    const careerExperience = {
      current: true,
      employmentType: "full_time",
      endDate: null,
      enSummary: "Research systems",
      enTitle: "Researcher",
      frSummary: "Systèmes de recherche",
      frTitle: "Chercheuse",
      location: "Lubumbashi",
      locationType: "hybrid",
      organization: "Example Lab",
      skills: "Research",
      startDate: "2024-01-01",
    };
    const careerItem = {
      associatedWith: "",
      cause: "",
      contributors: "",
      credentialId: "",
      current: false,
      enDescription: "Graduate programme",
      enDetails: "",
      endDate: "2023-06-01",
      enSubtitle: "Research",
      enTitle: "MSc",
      frDescription: "Programme de master",
      frDetails: "",
      frSubtitle: "Recherche",
      frTitle: "Master",
      kind: "education",
      mediaUrls: "",
      organization: "Example University",
      proficiency: "",
      score: "",
      skills: "Research",
      startDate: "2021-09-01",
      url: "https://example.edu",
    };
    const profile = {
      enHeadline: "Researcher",
      enName: "Academic profile",
      enSummary: "Research profile",
      frHeadline: "Chercheuse",
      frName: "Profil académique",
      frSummary: "Profil de recherche",
      primaryLocale: "en",
      selectedLinkIds: [LINK_ID],
    };
    const opportunityDetails = {
      deadline: "2026-10-31",
      description: "A funded research role.",
      location: "Remote",
      organization: "Example University",
      sourceLocale: "en",
      title: "Research fellowship",
      type: "fellowship",
    };

    const mutations = [
      {
        arguments: {
          name: "Ada Example",
          phoneNumber: "+243 000 000 000",
          physicalAddress: "Lubumbashi, DRC",
        },
        name: "update_account_contact",
      },
      {
        arguments: { label: "Portfolio", url: "https://example.com" },
        name: "create_account_link",
      },
      {
        arguments: { label: "Work", linkId: LINK_ID, url: "https://example.com/work" },
        name: "update_account_link",
      },
      { arguments: { linkId: LINK_ID }, name: "delete_account_link" },
      { arguments: careerExperience, name: "create_career_experience" },
      {
        arguments: { ...careerExperience, experienceId: EXPERIENCE_ID },
        name: "update_career_experience",
      },
      {
        arguments: { experienceId: EXPERIENCE_ID },
        name: "delete_career_experience",
      },
      { arguments: careerItem, name: "create_career_item" },
      { arguments: { ...careerItem, itemId: ITEM_ID }, name: "update_career_item" },
      { arguments: { itemId: ITEM_ID }, name: "delete_career_item" },
      { arguments: profile, name: "create_profile" },
      { arguments: { ...profile, profileId: PROFILE_ID }, name: "update_profile" },
      { arguments: { profileId: PROFILE_ID }, name: "delete_profile" },
      {
        arguments: { experienceId: EXPERIENCE_ID, profileId: PROFILE_ID },
        name: "attach_profile_experience",
      },
      {
        arguments: { experienceId: EXPERIENCE_ID, profileId: PROFILE_ID },
        name: "detach_profile_experience",
      },
      {
        arguments: { itemId: ITEM_ID, profileId: PROFILE_ID },
        name: "attach_profile_item",
      },
      {
        arguments: { itemId: ITEM_ID, profileId: PROFILE_ID },
        name: "detach_profile_item",
      },
      { arguments: opportunityDetails, name: "create_opportunity" },
      {
        arguments: { ...opportunityDetails, opportunityId: OPPORTUNITY_ID },
        name: "update_opportunity",
      },
      {
        arguments: { opportunityId: OPPORTUNITY_ID, status: "closed" },
        name: "update_opportunity_status",
      },
      { arguments: { opportunityId: OPPORTUNITY_ID }, name: "delete_opportunity" },
      {
        arguments: {
          locale: "en",
          opportunityId: OPPORTUNITY_ID,
          priority: "high",
          profileId: PROFILE_ID,
        },
        name: "create_application",
      },
      {
        arguments: {
          applicationId: APPLICATION_ID,
          locale: "en",
          nextAction: "Submit references",
          notes: "Prepare the research statement.",
          priority: "high",
          profileId: PROFILE_ID,
        },
        name: "update_application",
      },
      {
        arguments: { applicationId: APPLICATION_ID, status: "submitted" },
        name: "update_application_status",
      },
      { arguments: { applicationId: APPLICATION_ID }, name: "delete_application" },
      {
        arguments: {
          applicationId: APPLICATION_ID,
          description: "Upload the signed form.",
          title: "Application form",
        },
        name: "create_requirement",
      },
      {
        arguments: {
          applicationId: APPLICATION_ID,
          completed: true,
          requirementId: REQUIREMENT_ID,
        },
        name: "set_requirement_completed",
      },
      {
        arguments: { applicationId: APPLICATION_ID, requirementId: REQUIREMENT_ID },
        name: "delete_requirement",
      },
    ];

    for (const mutation of mutations) {
      const response = await client.callTool(mutation);
      expect(response.isError, mutation.name).not.toBe(true);
      expect(response.structuredContent, mutation.name).toBeDefined();
    }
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
