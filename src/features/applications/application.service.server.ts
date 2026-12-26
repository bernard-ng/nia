import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";
import { entityIdSchema } from "~/core/api/contracts";

import {
  createApplicationSchema,
  createRequirementSchema,
  deleteRequirementSchema,
  setApplicationStatusSchema,
  setRequirementCompletedSchema,
  updateApplicationDetailsSchema,
  updateApplicationSchema,
} from "./application.contracts";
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
} from "./application.repository.server";
import { readApplicationsExportForUser } from "./application-export.repository.server";

async function reloadApplication(userId: string, applicationId: string) {
  const application = await readApplicationDetailForUser(userId, applicationId);
  if (!application) throw new Error("Application could not be reloaded");
  return application;
}

export function createApplicationService(actor: Actor) {
  return {
    create: (input: z.input<typeof createApplicationSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const created = await appendApplicationFromOpportunityForUser(
          actor.userId,
          createApplicationSchema.parse(input),
        );
        return reloadApplication(actor.userId, created.id);
      }),
    delete: (id: string) =>
      runAction(actor, WRITE_PERMISSION, () => deleteApplicationRecord(entityIdSchema.parse(id))),
    export: () =>
      runAction(actor, READ_PERMISSION, () => readApplicationsExportForUser(actor.userId)),
    get: (id: string) =>
      runAction(actor, READ_PERMISSION, () =>
        readApplicationDetailForUser(actor.userId, entityIdSchema.parse(id)),
      ),
    list: () => runAction(actor, READ_PERMISSION, () => readApplicationsForUser(actor.userId)),
    requirements: {
      create: (input: z.input<typeof createRequirementSchema>) =>
        runAction(actor, WRITE_PERMISSION, async () => {
          const value = createRequirementSchema.parse(input);
          await createRequirementRecord(value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
      delete: (input: z.input<typeof deleteRequirementSchema>) =>
        runAction(actor, WRITE_PERMISSION, async () => {
          const value = deleteRequirementSchema.parse(input);
          await deleteRequirementRecord(value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
      setCompleted: (input: z.input<typeof setRequirementCompletedSchema>) =>
        runAction(actor, WRITE_PERMISSION, async () => {
          const value = setRequirementCompletedSchema.parse(input);
          await setRequirementCompletedRecordForUser(actor.userId, value);
          return reloadApplication(actor.userId, value.applicationId);
        }),
    },
    setStatus: (input: z.input<typeof setApplicationStatusSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const value = setApplicationStatusSchema.parse(input);
        await setApplicationStatusRecordForUser(actor.userId, value);
        return reloadApplication(actor.userId, value.id);
      }),
    update: (input: z.input<typeof updateApplicationSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const value = updateApplicationSchema.parse(input);
        await updateApplicationRecord(value);
        return reloadApplication(actor.userId, value.id);
      }),
    updateDetails: (input: z.input<typeof updateApplicationDetailsSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const value = updateApplicationDetailsSchema.parse(input);
        const current = await reloadApplication(actor.userId, value.id);
        await updateApplicationRecord({ ...value, status: current.status });
        return reloadApplication(actor.userId, value.id);
      }),
  };
}
