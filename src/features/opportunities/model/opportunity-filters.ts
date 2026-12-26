import type { ColumnFiltersState } from "@tanstack/react-table";

import type { OpportunitySearch } from "./opportunity-route.contracts";

/** The address of the page as filters of the table. The tab is the filter of the status. */
export function toColumnFilters(search: OpportunitySearch): ColumnFiltersState {
  return [
    { id: "status", value: search.tab === "all" ? [] : search.tab },
    { id: "type", value: search.type },
    { id: "organization", value: search.organization },
    { id: "sourceLocale", value: search.language },
  ].filter(({ value }) => value.length > 0);
}

/** The address is checked again when it is read, so an unknown value never reaches the page. */
export function fromColumnFilters(filters: ColumnFiltersState) {
  function filterValue(columnId: string) {
    return filters.find(({ id }) => id === columnId)?.value;
  }

  return {
    language: filterValue("sourceLocale") ?? [],
    organization: filterValue("organization") ?? [],
    tab: filterValue("status") ?? "all",
    type: filterValue("type") ?? [],
  } as Pick<OpportunitySearch, "language" | "organization" | "tab" | "type">;
}
