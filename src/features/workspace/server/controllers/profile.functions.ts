import { createServerFn } from "@tanstack/react-start";

import {
  entityIdInputSchema,
  exportProfileResumeSchema,
  profileExperienceLinkSchema,
  profileInputSchema,
  profileItemLinkSchema,
  updateProfileSchema,
} from "~/features/workspace/domain/contracts";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export const getProfiles = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.profiles.list();
});

export const getProfile = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.get(data.id);
  });

export const createProfile = createServerFn({ method: "POST" })
  .validator(profileInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.create(data);
  });

export const updateProfile = createServerFn({ method: "POST" })
  .validator(updateProfileSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.update(data);
  });

export const deleteProfile = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.delete(data.id);
  });

export const reuseProfileItem = createServerFn({ method: "POST" })
  .validator(profileItemLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.attachItem(data);
  });

export const removeProfileItem = createServerFn({ method: "POST" })
  .validator(profileItemLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.detachItem(data);
  });

export const reuseProfileExperience = createServerFn({ method: "POST" })
  .validator(profileExperienceLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.attachExperience(data);
  });

export const removeProfileExperience = createServerFn({ method: "POST" })
  .validator(profileExperienceLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.detachExperience(data);
  });

export const exportProfileResume = createServerFn({ method: "POST" })
  .validator(exportProfileResumeSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.profiles.exportResume(data);
  });
