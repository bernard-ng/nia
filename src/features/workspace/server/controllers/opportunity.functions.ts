import { createServerFn } from "@tanstack/react-start";

import {
  createOpportunitySchema,
  entityIdInputSchema,
  setOpportunityStatusSchema,
  updateOpportunitySchema,
} from "~/features/workspace/domain/contracts";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export const getOpportunities = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.opportunities.list();
});

export const getOpportunity = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.opportunities.get(data.id);
  });

export const getOpenOpportunities = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.opportunities.listEligibleForApplication();
});

export const createOpportunity = createServerFn({ method: "POST" })
  .validator(createOpportunitySchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.opportunities.create(data);
  });

export const updateOpportunity = createServerFn({ method: "POST" })
  .validator(updateOpportunitySchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.opportunities.update(data);
  });

export const setOpportunityStatus = createServerFn({ method: "POST" })
  .validator(setOpportunityStatusSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.opportunities.setStatus(data);
  });

export const deleteOpportunity = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.opportunities.delete(data.id);
  });
