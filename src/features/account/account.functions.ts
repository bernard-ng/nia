import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";
import { entityIdInputSchema } from "~/core/api/contracts";

import { accountSettingsSchema, saveAccountLinkSchema } from "./account.contracts";

export const getAccountSettings = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.account.get();
});

export const updateAccountSettings = createServerFn({ method: "POST" })
  .validator(accountSettingsSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.account.update(data);
  });

export const getAccountLinks = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.account.links.list();
});

export const saveAccountLink = createServerFn({ method: "POST" })
  .validator(saveAccountLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return data.id
      ? api.account.links.update({ ...data, id: data.id })
      : api.account.links.create(data);
  });

export const deleteAccountLink = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.account.links.delete(data.id);
  });
