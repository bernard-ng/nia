import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { queryKeys } from "~/core/query/query-keys";

import {
  deleteAccountLink,
  getAccountLinks,
  saveAccountLink,
  updateAccountSettings,
} from "./account.functions";

export type AccountLink = Awaited<ReturnType<typeof getAccountLinks>>[number];

export function accountLinksQuery() {
  return queryOptions({ queryFn: () => getAccountLinks(), queryKey: queryKeys.accountLinks });
}

/** The forms show their error next to what was typed. */
export function updateAccountSettingsMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.profiles], successMessage: "Account saved" },
    mutationFn: (data: Parameters<typeof updateAccountSettings>[0]["data"]) =>
      updateAccountSettings({ data }),
  });
}

export function saveAccountLinkMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.accountLinks, queryKeys.profiles] },
    mutationFn: (data: Parameters<typeof saveAccountLink>[0]["data"]) => saveAccountLink({ data }),
  });
}

export function deleteAccountLinkMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not delete the link. Try again.",
      invalidates: [queryKeys.accountLinks, queryKeys.profiles],
    },
    mutationFn: (id: string) => deleteAccountLink({ data: { id } }),
  });
}
