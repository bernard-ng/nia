import type { z } from "zod";

import {
  accountContactSchema,
  accountSettingsSchema,
  createAccountLinkSchema,
  entityIdSchema,
  onboardingCareerSchema,
  updateAccountLinkSchema,
} from "~/features/workspace/domain/contracts";

import {
  completeOnboardingCareerRecord,
  deleteAccountLinkRecord,
  readAccountLinks,
  readAccountSettings,
  saveAccountLinkRecord,
  updateAccountSettingsRecord,
} from "../../repositories/account.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

export function createAccountService(actor: WorkspaceActor) {
  return {
    completeOnboarding: (input: z.input<typeof onboardingCareerSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        completeOnboardingCareerRecord(onboardingCareerSchema.parse(input)),
      ),
    get: () => runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readAccountSettings()),
    links: {
      create: (input: z.input<typeof createAccountLinkSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          saveAccountLinkRecord(createAccountLinkSchema.parse(input)),
        ),
      delete: (id: string) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          deleteAccountLinkRecord(entityIdSchema.parse(id)),
        ),
      list: () => runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readAccountLinks()),
      update: (input: z.input<typeof updateAccountLinkSchema>) =>
        runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
          saveAccountLinkRecord(updateAccountLinkSchema.parse(input)),
        ),
    },
    update: (input: z.input<typeof accountSettingsSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        updateAccountSettingsRecord(accountSettingsSchema.parse(input)),
      ),
    updateContact: (input: z.input<typeof accountContactSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, async () => {
        const current = await readAccountSettings();
        return updateAccountSettingsRecord({
          ...accountContactSchema.parse(input),
          email: current.email,
        });
      }),
  };
}
