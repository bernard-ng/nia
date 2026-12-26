import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { type ExportFormat, downloadExport } from "~/core/lib/files/export-file";
import { queryKeys } from "~/core/query/query-keys";

import type { ApplicationStatus, ApplicationSummary } from "./application.contracts";
import {
  createApplication,
  createRequirement,
  deleteApplication,
  deleteRequirement,
  exportApplications,
  getApplication,
  listApplications,
  setApplicationStatus,
  setRequirementCompleted,
  updateApplication,
} from "./application.functions";
import { applicationsExport } from "./model/applications-export";

export function applicationsQuery() {
  return queryOptions({
    queryFn: () => listApplications(),
    queryKey: queryKeys.applications,
  });
}

export function exportApplicationsMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not export the applications. Try again." },
    mutationFn: async (format: ExportFormat) =>
      downloadExport(format, applicationsExport(await exportApplications())),
  });
}

export function applicationQuery(id: string) {
  return queryOptions({
    queryFn: () => getApplication({ data: { id } }),
    queryKey: queryKeys.application(id),
  });
}

/** The form shows the error next to what was typed. */
export function createApplicationMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.applications, queryKeys.opportunities] },
    mutationFn: (data: Parameters<typeof createApplication>[0]["data"]) =>
      createApplication({ data }),
  });
}

export function updateApplicationMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.applications, queryKeys.opportunities] },
    mutationFn: (data: Parameters<typeof updateApplication>[0]["data"]) =>
      updateApplication({ data }),
  });
}

/** Moves the application at once, and puts it back when the server refuses. */
export function setApplicationStatusMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not change the status. Try again.",
      invalidates: [queryKeys.applications, queryKeys.opportunities],
    },
    mutationFn: (data: { id: string; status: ApplicationStatus }) => setApplicationStatus({ data }),
    onError: (_error, _variables, previous, { client }) => {
      client.setQueryData(queryKeys.applications, previous);
    },
    onMutate: async ({ id, status }, { client }) => {
      await client.cancelQueries({ exact: true, queryKey: queryKeys.applications });

      const previous = client.getQueryData<ApplicationSummary[]>(queryKeys.applications);

      client.setQueryData<ApplicationSummary[]>(queryKeys.applications, (applications) =>
        applications?.map((application) =>
          application.id === id ? { ...application, status } : application,
        ),
      );

      return previous;
    },
  });
}

export function deleteApplicationMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not delete the application. Try again.",
      successMessage: "Application deleted",
    },
    mutationFn: (id: string) => deleteApplication({ data: { id } }),
  });
}

export function createRequirementMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.applications] },
    mutationFn: (data: Parameters<typeof createRequirement>[0]["data"]) =>
      createRequirement({ data }),
  });
}

export function setRequirementCompletedMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not update the requirement. Try again.",
      invalidates: [queryKeys.applications],
    },
    mutationFn: (data: Parameters<typeof setRequirementCompleted>[0]["data"]) =>
      setRequirementCompleted({ data }),
  });
}

export function deleteRequirementMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not delete the requirement. Try again.",
      invalidates: [queryKeys.applications],
      successMessage: "Requirement deleted",
    },
    mutationFn: (data: Parameters<typeof deleteRequirement>[0]["data"]) =>
      deleteRequirement({ data }),
  });
}
