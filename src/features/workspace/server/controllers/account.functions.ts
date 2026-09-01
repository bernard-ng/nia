import { createServerFn } from "@tanstack/react-start";

import {
  accountSettingsSchema,
  entityIdInputSchema,
  onboardingCareerSchema,
  saveAccountLinkSchema,
} from "~/features/workspace/domain/contracts";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export const getAccountSettings = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.account.get();
});

export const updateAccountSettings = createServerFn({ method: "POST" })
  .validator(accountSettingsSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.account.update(data);
  });

export const getAccountLinks = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.account.links.list();
});

export const saveAccountLink = createServerFn({ method: "POST" })
  .validator(saveAccountLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return data.id
      ? api.account.links.update({ ...data, id: data.id })
      : api.account.links.create(data);
  });

export const deleteAccountLink = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.account.links.delete(data.id);
  });

export const completeOnboardingCareer = createServerFn({ method: "POST" })
  .validator(onboardingCareerSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.account.completeOnboarding(data);
  });
