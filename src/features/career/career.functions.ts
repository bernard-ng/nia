import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";
import { entityIdInputSchema } from "~/core/api/contracts";

import {
  careerExperienceInputSchema,
  careerItemInputSchema,
  updateCareerExperienceSchema,
  updateCareerItemSchema,
} from "./career.contracts";

export const getCareerLibrary = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.career.list();
});

export const createCareerItem = createServerFn({ method: "POST" })
  .validator(careerItemInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.items.create(data);
  });

export const updateCareerItem = createServerFn({ method: "POST" })
  .validator(updateCareerItemSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.items.update(data);
  });

export const deleteCareerItem = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.items.delete(data.id);
  });

export const createCareerExperience = createServerFn({ method: "POST" })
  .validator(careerExperienceInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.experiences.create(data);
  });

export const updateCareerExperience = createServerFn({ method: "POST" })
  .validator(updateCareerExperienceSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.experiences.update(data);
  });

export const deleteCareerExperience = createServerFn({ method: "POST" })
  .validator(entityIdInputSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.career.experiences.delete(data.id);
  });
