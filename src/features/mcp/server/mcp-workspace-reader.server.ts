import {
  appendApplicationFromOpportunityForUser,
  appendOpportunityForUser,
  readApplicationDetailForUser,
  readApplicationsForUser,
  readOpportunitiesForUser,
  readProfileForUser,
  readProfilesForUser,
  readWorkspaceUserForUser,
  setApplicationStatusRecordForUser,
  setRequirementCompletedRecordForUser,
} from "~/features/workspace/server/workspace.repository.server";

import { hasMcpWriteScope } from "./mcp-auth.server";

const TERMINAL_APPLICATION_STATUSES = new Set(["accepted", "rejected", "withdrawn"]);

type CreateOpportunityInput = Omit<Parameters<typeof appendOpportunityForUser>[1], "status">;
type CreateApplicationInput = Parameters<typeof appendApplicationFromOpportunityForUser>[1];
type UpdateApplicationStatusInput = Parameters<typeof setApplicationStatusRecordForUser>[1];
type SetRequirementCompletedInput = Parameters<typeof setRequirementCompletedRecordForUser>[1];

export function createMcpWorkspaceReader(userId: string, scopes: string[]) {
  function requireWriteScope() {
    if (!hasMcpWriteScope(scopes))
      throw new Error("This MCP token does not have workspace:write scope");
  }

  return {
    async createApplication(input: CreateApplicationInput) {
      requireWriteScope();
      const created = await appendApplicationFromOpportunityForUser(userId, input);
      const application = await readApplicationDetailForUser(userId, created.id);
      if (!application) throw new Error("Application could not be reloaded");
      return application;
    },
    createOpportunity(input: CreateOpportunityInput) {
      requireWriteScope();
      return appendOpportunityForUser(userId, { ...input, status: "open" });
    },
    async getApplication(applicationId: string) {
      return readApplicationDetailForUser(userId, applicationId);
    },
    async getOpportunity(opportunityId: string) {
      const [opportunities, applications] = await Promise.all([
        readOpportunitiesForUser(userId),
        readApplicationsForUser(userId),
      ]);
      const opportunity = opportunities.find((item) => item.id === opportunityId) ?? null;
      if (!opportunity) return null;
      return {
        application: applications.find((item) => item.opportunityId === opportunity.id) ?? null,
        opportunity,
      };
    },
    async getProfile(profileId: string) {
      return readProfileForUser(userId, profileId);
    },
    async getWorkspaceOverview() {
      const [user, applications, opportunities, profiles] = await Promise.all([
        readWorkspaceUserForUser(userId),
        readApplicationsForUser(userId),
        readOpportunitiesForUser(userId),
        readProfilesForUser(userId),
      ]);
      const activeApplications = applications.filter(
        (application) => !TERMINAL_APPLICATION_STATUSES.has(application.status),
      );
      const today = new Date().toISOString().slice(0, 10);
      const nextDeadline =
        activeApplications
          .filter((application) => application.deadline && application.deadline >= today)
          .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))[0] ?? null;
      return {
        counts: {
          activeApplications: activeApplications.length,
          applications: applications.length,
          openOpportunities: opportunities.filter((opportunity) => opportunity.status === "open")
            .length,
          opportunities: opportunities.length,
          profiles: profiles.length,
        },
        nextDeadline,
        user: { id: user.id, name: user.name },
      };
    },
    listApplications() {
      return readApplicationsForUser(userId);
    },
    listOpportunities() {
      return readOpportunitiesForUser(userId);
    },
    listProfiles() {
      return readProfilesForUser(userId);
    },
    async setRequirementCompleted(input: SetRequirementCompletedInput) {
      requireWriteScope();
      await setRequirementCompletedRecordForUser(userId, input);
      const application = await readApplicationDetailForUser(userId, input.applicationId);
      if (!application) throw new Error("Application could not be reloaded");
      return application;
    },
    async updateApplicationStatus(input: UpdateApplicationStatusInput) {
      requireWriteScope();
      await setApplicationStatusRecordForUser(userId, input);
      const application = await readApplicationDetailForUser(userId, input.id);
      if (!application) throw new Error("Application could not be reloaded");
      return application;
    },
  };
}

export type McpWorkspaceReader = ReturnType<typeof createMcpWorkspaceReader>;
