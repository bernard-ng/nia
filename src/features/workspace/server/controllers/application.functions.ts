import { createServerFn } from "@tanstack/react-start";

import {
  applicationFiltersSchema,
  createApplicationSchema,
  createRequirementSchema,
  deleteRequirementSchema,
  entityIdInputSchema,
  setApplicationStatusSchema,
  setRequirementCompletedSchema,
  updateApplicationSchema,
} from "~/features/workspace/domain/contracts";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export { applicationFiltersSchema };

export const listApplications = createServerFn({ method: "GET" })
  .validator(applicationFiltersSchema)
  .handler(async () => {
    const api = await createAppWorkspaceApi();
    return api.applications.list();
  });

export const getApplication = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.get(data.id);
  });

export const createApplication = createServerFn({ method: "POST" })
  .validator(createApplicationSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.create(data);
  });

export const updateApplication = createServerFn({ method: "POST" })
  .validator(updateApplicationSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.update(data);
  });

export const setApplicationStatus = createServerFn({ method: "POST" })
  .validator(setApplicationStatusSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.setStatus(data);
  });

export const deleteApplication = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.delete(data.id);
  });

export const createRequirement = createServerFn({ method: "POST" })
  .validator(createRequirementSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.requirements.create(data);
  });

export const setRequirementCompleted = createServerFn({ method: "POST" })
  .validator(setRequirementCompletedSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.requirements.setCompleted(data);
  });

export const deleteRequirement = createServerFn({ method: "POST" })
  .validator(deleteRequirementSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.applications.requirements.delete(data);
  });
