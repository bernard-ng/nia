import type { z } from "zod";

import {
  createApplicationSchema,
  createRequirementSchema,
  deleteRequirementSchema,
  entityIdSchema,
  setApplicationStatusSchema,
  setRequirementCompletedSchema,
  updateApplicationDetailsSchema,
  updateApplicationSchema,
} from "~/features/workspace/domain/contracts";

import {
  appendApplicationFromOpportunityForUser,
  createRequirementRecord,
  deleteApplicationRecord,
  deleteRequirementRecord,
  readApplicationDetailForUser,
  readApplicationsForUser,
  setApplicationStatusRecordForUser,
  setRequirementCompletedRecordForUser,
  updateApplicationRecord,
} from "../../repositories/application.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

async function reloadApplication(userId: string, applicationId: string) {
  const application = await readApplicationDetailForUser(userId, applicationId);
  if (!application) throw new Error("Application could not be reloaded");
  return application;
}

export function createApplicationService(actor: WorkspaceActor) {
  return {
    create: (input: z.input<typeof createApplicationSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const created = await appendApplicationFromOpportunityForUser(
          actor.userId,
          createApplicationSchema.parse(input),
        );
        return reloadApplication(actor.userId, created.id);
      }),
    delete: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteApplicationRecord(entityIdSchema.parse(id)),
      ),
    get: (id: string) =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () =>
        readApplicationDetailForUser(actor.userId, entityIdSchema.parse(id)),
      ),
    list: () =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () =>
        readApplicationsForUser(actor.userId),
      ),
    requirements: {
      create: (input: z.input<typeof createRequirementSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
          const value = createRequirementSchema.parse(input);
          await createRequirementRecord(value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
      delete: (input: z.input<typeof deleteRequirementSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
          const value = deleteRequirementSchema.parse(input);
          await deleteRequirementRecord(value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
      setCompleted: (input: z.input<typeof setRequirementCompletedSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
          const value = setRequirementCompletedSchema.parse(input);
          await setRequirementCompletedRecordForUser(actor.userId, value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
    },
    setStatus: (input: z.input<typeof setApplicationStatusSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const value = setApplicationStatusSchema.parse(input);
        await setApplicationStatusRecordForUser(actor.userId, value);
        return reloadApplication(actor.userId, value.id);
      }),
    update: (input: z.input<typeof updateApplicationSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const value = updateApplicationSchema.parse(input);
        await updateApplicationRecord(value);
        return reloadApplication(actor.userId, value.id);
      }),
    updateDetails: (input: z.input<typeof updateApplicationDetailsSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const value = updateApplicationDetailsSchema.parse(input);
        const current = await reloadApplication(actor.userId, value.id);
        await updateApplicationRecord({ ...value, status: current.status });
        return reloadApplication(actor.userId, value.id);
      }),
  };
}
