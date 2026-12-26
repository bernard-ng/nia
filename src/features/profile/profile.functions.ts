import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";
import { entityIdInputSchema } from "~/core/api/contracts";

import {
  exportProfileResumeSchema,
  profileExperienceLinkSchema,
  profileInputSchema,
  profileItemLinkSchema,
  updateProfileSchema,
} from "./profile.contracts";
import { exportProfileArchiveSchema, profileArchiveSchema } from "./profile-archive.contracts";

export const getProfiles = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.profiles.list();
});

export const getProfile = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.get(data.id);
  });

export const createProfile = createServerFn({ method: "POST" })
  .validator(profileInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.create(data);
  });

export const updateProfile = createServerFn({ method: "POST" })
  .validator(updateProfileSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.update(data);
  });

export const deleteProfile = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.delete(data.id);
  });

export const reuseProfileItem = createServerFn({ method: "POST" })
  .validator(profileItemLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.attachItem(data);
  });

export const removeProfileItem = createServerFn({ method: "POST" })
  .validator(profileItemLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.detachItem(data);
  });

export const reuseProfileExperience = createServerFn({ method: "POST" })
  .validator(profileExperienceLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.attachExperience(data);
  });

export const removeProfileExperience = createServerFn({ method: "POST" })
  .validator(profileExperienceLinkSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.detachExperience(data);
  });

export const exportProfileResume = createServerFn({ method: "POST" })
  .validator(exportProfileResumeSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.exportResume(data);
  });

export const exportProfileArchive = createServerFn({ method: "GET" })
  .validator(exportProfileArchiveSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.profiles.exportArchive(data);
  });

export const importProfileArchive = createServerFn({ method: "POST" })
  .validator(profileArchiveSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    await api.profiles.importArchive(data);
  });
