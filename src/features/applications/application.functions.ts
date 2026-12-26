import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";
import { entityIdInputSchema } from "~/core/api/contracts";

import {
  createApplicationSchema,
  createRequirementSchema,
  deleteRequirementSchema,
  setApplicationStatusSchema,
  setRequirementCompletedSchema,
  updateApplicationSchema,
} from "./application.contracts";

export const listApplications = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.applications.list();
});

export const exportApplications = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.applications.export();
});

export const getApplication = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.get(data.id);
  });

export const createApplication = createServerFn({ method: "POST" })
  .validator(createApplicationSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.create(data);
  });

export const updateApplication = createServerFn({ method: "POST" })
  .validator(updateApplicationSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.update(data);
  });

export const setApplicationStatus = createServerFn({ method: "POST" })
  .validator(setApplicationStatusSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.setStatus(data);
  });

export const deleteApplication = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.delete(data.id);
  });

export const createRequirement = createServerFn({ method: "POST" })
  .validator(createRequirementSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.requirements.create(data);
  });

export const setRequirementCompleted = createServerFn({ method: "POST" })
  .validator(setRequirementCompletedSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.requirements.setCompleted(data);
  });

export const deleteRequirement = createServerFn({ method: "POST" })
  .validator(deleteRequirementSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.applications.requirements.delete(data);
  });
