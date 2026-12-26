import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";
import { entityIdInputSchema } from "~/core/api/contracts";

import {
  createOpportunitySchema,
  importOpportunitiesSchema,
  setOpportunityStatusSchema,
  updateOpportunitySchema,
} from "./opportunity.contracts";

export const getOpportunities = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.opportunities.list();
});

export const getOpportunity = createServerFn({ method: "GET" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.get(data.id);
  });

export const getOpenOpportunities = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.opportunities.listEligibleForApplication();
});

export const createOpportunity = createServerFn({ method: "POST" })
  .validator(createOpportunitySchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.create(data);
  });

export const importOpportunities = createServerFn({ method: "POST" })
  .validator(importOpportunitiesSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.import(data);
  });

export const updateOpportunity = createServerFn({ method: "POST" })
  .validator(updateOpportunitySchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.update(data);
  });

export const setOpportunityStatus = createServerFn({ method: "POST" })
  .validator(setOpportunityStatusSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.setStatus(data);
  });

export const deleteOpportunity = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.opportunities.delete(data.id);
  });
