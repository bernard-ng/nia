import type { z } from "zod";

import {
  createOpportunitySchema,
  entityIdSchema,
  setOpportunityStatusSchema,
  updateOpportunityDetailsSchema,
  updateOpportunitySchema,
} from "~/features/workspace/domain/contracts";

import { readApplicationsForUser } from "../../repositories/application.repository.server";
import {
  appendOpportunity,
  deleteOpportunityRecord,
  readOpenOpportunities,
  readOpportunitiesForUser,
  updateOpportunityRecord,
  updateOpportunityStatus,
} from "../../repositories/opportunity.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

export function createOpportunityService(actor: WorkspaceActor) {
  return {
    create: (input: z.input<typeof createOpportunitySchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        appendOpportunity({ ...createOpportunitySchema.parse(input), status: "open" }),
      ),
    delete: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteOpportunityRecord(entityIdSchema.parse(id)),
      ),
    get: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, async () => {
        const opportunityId = entityIdSchema.parse(id);
        const [opportunities, applications] = await Promise.all([
          readOpportunitiesForUser(actor.userId),
          readApplicationsForUser(actor.userId),
        ]);
        const opportunity = opportunities.find((item) => item.id === opportunityId) ?? null;
        if (!opportunity) return null;
        return {
          application: applications.find((item) => item.opportunityId === opportunity.id) ?? null,
          opportunity,
        };
      }),
    list: () =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () =>
        readOpportunitiesForUser(actor.userId),
      ),
    listEligibleForApplication: () =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readOpenOpportunities()),
    setStatus: (input: z.input<typeof setOpportunityStatusSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        updateOpportunityStatus(setOpportunityStatusSchema.parse(input)),
      ),
    update: (input: z.input<typeof updateOpportunitySchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        updateOpportunityRecord(updateOpportunitySchema.parse(input)),
      ),
    updateDetails: (input: z.input<typeof updateOpportunityDetailsSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const value = updateOpportunityDetailsSchema.parse(input);
        const current = await readOpportunitiesForUser(actor.userId);
        const opportunity = current.find((item) => item.id === value.id);
        if (!opportunity) throw new Error("Opportunity not found");
        return updateOpportunityRecord({ ...value, status: opportunity.status });
      }),
  };
}
