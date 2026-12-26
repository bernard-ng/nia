import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { queryKeys } from "~/core/query/query-keys";

import {
  createCareerExperience,
  createCareerItem,
  deleteCareerExperience,
  deleteCareerItem,
  getCareerLibrary,
  updateCareerExperience,
  updateCareerItem,
} from "./career.functions";

export type CareerLibrary = Awaited<ReturnType<typeof getCareerLibrary>>;
export type CareerExperience = CareerLibrary["experiences"][number];
export type CareerItem = CareerLibrary["items"][number];

/** A profile shows the entries of the library, so both change together. */
const invalidates = [queryKeys.career, queryKeys.profiles];

export function careerLibraryQuery() {
  return queryOptions({ queryFn: () => getCareerLibrary(), queryKey: queryKeys.career });
}

/** The forms show their error next to what was typed. */
export function createCareerExperienceMutation() {
  return mutationOptions({
    meta: { invalidates },
    mutationFn: (data: Parameters<typeof createCareerExperience>[0]["data"]) =>
      createCareerExperience({ data }),
  });
}

export function updateCareerExperienceMutation() {
  return mutationOptions({
    meta: { invalidates },
    mutationFn: (data: Parameters<typeof updateCareerExperience>[0]["data"]) =>
      updateCareerExperience({ data }),
  });
}

export function deleteCareerExperienceMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not delete the experience. Try again.", invalidates },
    mutationFn: (id: string) => deleteCareerExperience({ data: { id } }),
  });
}

export function createCareerItemMutation() {
  return mutationOptions({
    meta: { invalidates },
    mutationFn: (data: Parameters<typeof createCareerItem>[0]["data"]) =>
      createCareerItem({ data }),
  });
}

export function updateCareerItemMutation() {
  return mutationOptions({
    meta: { invalidates },
    mutationFn: (data: Parameters<typeof updateCareerItem>[0]["data"]) =>
      updateCareerItem({ data }),
  });
}

export function deleteCareerItemMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not delete the entry. Try again.", invalidates },
    mutationFn: (id: string) => deleteCareerItem({ data: { id } }),
  });
}
