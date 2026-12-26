import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { type ExportFormat, downloadExport } from "~/core/lib/files/export-file";
import { queryKeys } from "~/core/query/query-keys";

import { profilesExport } from "./model/profiles-export";
import {
  createProfile,
  deleteProfile,
  exportProfileArchive,
  exportProfileResume,
  getProfile,
  getProfiles,
  importProfileArchive,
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

/** Without a profile, the file holds all of them. */
export function exportProfilesMutation(profileId?: string) {
  return mutationOptions({
    meta: { errorMessage: "Could not export the profiles. Try again." },
    mutationFn: async (format: ExportFormat) =>
      downloadExport(format, profilesExport(await exportProfileArchive({ data: { profileId } }))),
  });
}

/** The window of the import shows the error. */
export function importProfilesMutation() {
  return mutationOptions({
    meta: { invalidates: [...invalidates, queryKeys.accountLinks] },
    mutationFn: (data: Parameters<typeof importProfileArchive>[0]["data"]) =>
      importProfileArchive({ data }),
  });
}

/** The window of the export shows the error. */
export function exportProfileResumeMutation() {
  return mutationOptions({
    mutationFn: (data: Parameters<typeof exportProfileResume>[0]["data"]) =>
      exportProfileResume({ data }),
  });
}
