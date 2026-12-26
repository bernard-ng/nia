import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { type ExportFormat, downloadExport } from "~/core/lib/files/export-file";
import { queryKeys } from "~/core/query/query-keys";

import { opportunitiesExport } from "./model/opportunity-table";
import type { ImportedOpportunity } from "./opportunity.contracts";
import {
  createOpportunity,
  deleteOpportunity,
  getOpenOpportunities,
  getOpportunities,
  getOpportunity,
  importOpportunities,
  setOpportunityStatus,
  updateOpportunity,
} from "./opportunity.functions";

export function opportunitiesQuery() {
  return queryOptions({
    queryFn: () => getOpportunities(),
    queryKey: queryKeys.opportunities,
  });
}

/** The opportunities that an application can start from. */
export function openOpportunitiesQuery() {
  return queryOptions({
    queryFn: () => getOpenOpportunities(),
    queryKey: queryKeys.openOpportunities,
  });
}

export function opportunityQuery(id: string) {
  return queryOptions({
    queryFn: () => getOpportunity({ data: { id } }),
    queryKey: queryKeys.opportunity(id),
  });
}

/** The form shows the error next to what was typed. */
export function createOpportunityMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.opportunities], successMessage: "Opportunity added" },
    mutationFn: (data: Parameters<typeof createOpportunity>[0]["data"]) =>
      createOpportunity({ data }),
  });
}

/** The window of the import shows the error. */
export function importOpportunitiesMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.opportunities] },
    mutationFn: (opportunities: ImportedOpportunity[]) =>
      importOpportunities({ data: { opportunities } }),
  });
}

export function exportOpportunitiesMutation() {
  return mutationOptions({
    meta: { errorMessage: "Could not export the opportunities. Try again." },
    mutationFn: async (format: ExportFormat) =>
      downloadExport(format, opportunitiesExport(await getOpportunities())),
  });
}

export function updateOpportunityMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.opportunities, queryKeys.applications] },
    mutationFn: (data: Parameters<typeof updateOpportunity>[0]["data"]) =>
      updateOpportunity({ data }),
  });
}

export function setOpportunityStatusMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not change the status. Try again.",
      invalidates: [queryKeys.opportunities],
    },
    mutationFn: (data: Parameters<typeof setOpportunityStatus>[0]["data"]) =>
      setOpportunityStatus({ data }),
  });
}

export function deleteOpportunityMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "An opportunity with an application cannot be deleted.",
      successMessage: "Opportunity deleted",
    },
    mutationFn: (id: string) => deleteOpportunity({ data: { id } }),
  });
}
