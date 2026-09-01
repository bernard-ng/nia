import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";
import { entityIdSchema } from "~/core/api/contracts";

import {
  accountContactSchema,
  accountSettingsSchema,
  createAccountLinkSchema,
  updateAccountLinkSchema,
} from "./account.contracts";
import {
  deleteAccountLinkRecord,
  readAccountLinks,
  readAccountSettings,
  saveAccountLinkRecord,
  updateAccountSettingsRecord,
} from "./account.repository.server";

export function createAccountService(actor: Actor) {
  return {
    get: () => runAction(actor, READ_PERMISSION, () => readAccountSettings()),
    links: {
      create: (input: z.input<typeof createAccountLinkSchema>) =>
        runAction(actor, WRITE_PERMISSION, () =>
          saveAccountLinkRecord(createAccountLinkSchema.parse(input)),
        ),
      delete: (id: string) =>
        runAction(actor, WRITE_PERMISSION, () => deleteAccountLinkRecord(entityIdSchema.parse(id))),
      list: () => runAction(actor, READ_PERMISSION, () => readAccountLinks()),
      update: (input: z.input<typeof updateAccountLinkSchema>) =>
        runAction(actor, WRITE_PERMISSION, () =>
          saveAccountLinkRecord(updateAccountLinkSchema.parse(input)),
        ),
    },
    update: (input: z.input<typeof accountSettingsSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        updateAccountSettingsRecord(accountSettingsSchema.parse(input)),
      ),
    updateContact: (input: z.input<typeof accountContactSchema>) =>
      runAction(actor, WRITE_PERMISSION, async () => {
        const current = await readAccountSettings();
        return updateAccountSettingsRecord({
          ...accountContactSchema.parse(input),
          email: current.email,
        });
      }),
  };
}
