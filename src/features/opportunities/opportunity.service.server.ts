import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";
import { entityIdSchema } from "~/core/api/contracts";
import { readApplicationsForUser } from "~/features/applications/application.repository.server";

import {
  createOpportunitySchema,
  importOpportunitiesSchema,
  setOpportunityStatusSchema,
  updateOpportunityDetailsSchema,
  updateOpportunitySchema,
} from "./opportunity.contracts";
import {
  appendOpportunitiesForUser,
  appendOpportunity,
  closeExpiredOpportunitiesForUser,
  deleteOpportunityRecord,
  readOpenOpportunities,
  readOpportunitiesForUser,
  updateOpportunityRecord,
  updateOpportunityStatus,
} from "./opportunity.repository.server";

export function createOpportunityService(actor: Actor) {
  return {
    create: (input: z.input<typeof createOpportunitySchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        appendOpportunity({ ...createOpportunitySchema.parse(input), status: "open" }),
      ),
    delete: (id: string) =>
      runAction(actor, WRITE_PERMISSION, () => deleteOpportunityRecord(entityIdSchema.parse(id))),
    get: (id: string) =>
      runAction(actor, READ_PERMISSION, async () => {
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
    import: (input: z.input<typeof importOpportunitiesSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const { opportunities } = importOpportunitiesSchema.parse(input);
        const result = await appendOpportunitiesForUser(actor.userId, opportunities);
        await closeExpiredOpportunitiesForUser(actor.userId);
        return result;
      }),
    list: () => runAction(actor, READ_PERMISSION, () => readOpportunitiesForUser(actor.userId)),
    listEligibleForApplication: () =>
      runAction(actor, READ_PERMISSION, () => readOpenOpportunities()),
    setStatus: (input: z.input<typeof setOpportunityStatusSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        updateOpportunityStatus(setOpportunityStatusSchema.parse(input)),
      ),
    update: (input: z.input<typeof updateOpportunitySchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        updateOpportunityRecord(updateOpportunitySchema.parse(input)),
      ),
    updateDetails: (input: z.input<typeof updateOpportunityDetailsSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const value = updateOpportunityDetailsSchema.parse(input);
        const current = await readOpportunitiesForUser(actor.userId);
        const opportunity = current.find((item) => item.id === value.id);
        if (!opportunity) throw new Error("Opportunity not found");
        return updateOpportunityRecord({ ...value, status: opportunity.status });
      }),
  };
}
