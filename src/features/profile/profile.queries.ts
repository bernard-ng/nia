import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { queryKeys } from "~/core/query/query-keys";

import {
  createProfile,
  deleteProfile,
  exportProfileResume,
  getProfile,
  getProfiles,
  removeProfileExperience,
  removeProfileItem,
  reuseProfileExperience,
  reuseProfileItem,
  updateProfile,
} from "./profile.functions";

export type ProfileDetail = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** The library counts the profiles that use each entry. */
const invalidates = [queryKeys.profiles, queryKeys.career];

export function profilesQuery() {
  return queryOptions({ queryFn: () => getProfiles(), queryKey: queryKeys.profiles });
}

export function profileQuery(id: string) {
  return queryOptions({
    queryFn: () => getProfile({ data: { id } }),
    queryKey: queryKeys.profile(id),
  });
}

/** The form shows its error next to what was typed. */
export function createProfileMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.profiles] },
    mutationFn: (data: Parameters<typeof createProfile>[0]["data"]) => createProfile({ data }),
  });
}

export function updateProfileMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.profiles] },
    mutationFn: (data: Parameters<typeof updateProfile>[0]["data"]) => updateProfile({ data }),
  });
}

export function deleteProfileMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not delete the profile. Try again.",
      successMessage: "Profile deleted",
    },
    mutationFn: (id: string) => deleteProfile({ data: { id } }),
  });
}

export function addProfileExperienceMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not add the experience. Try again.", invalidates },
    mutationFn: (data: Parameters<typeof reuseProfileExperience>[0]["data"]) =>
      reuseProfileExperience({ data }),
  });
}

export function removeProfileExperienceMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not remove the experience. Try again.", invalidates },
    mutationFn: (data: Parameters<typeof removeProfileExperience>[0]["data"]) =>
      removeProfileExperience({ data }),
  });
}

export function addProfileItemMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not add the entry. Try again.", invalidates },
    mutationFn: (data: Parameters<typeof reuseProfileItem>[0]["data"]) =>
      reuseProfileItem({ data }),
  });
}

export function removeProfileItemMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not remove the entry. Try again.", invalidates },
    mutationFn: (data: Parameters<typeof removeProfileItem>[0]["data"]) =>
      removeProfileItem({ data }),
  });
}

/** The window of the export shows the error. */
export function exportProfileResumeMutation() {
  return mutationOptions({
    mutationFn: (data: Parameters<typeof exportProfileResume>[0]["data"]) =>
      exportProfileResume({ data }),
  });
}
