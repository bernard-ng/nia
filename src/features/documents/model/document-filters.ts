import type { ColumnFiltersState } from "@tanstack/react-table";

import type { DocumentSearch } from "./document-route.contracts";

/** The address of the page as filters of the list. The tab is the filter of the category. */
export function toColumnFilters(search: DocumentSearch): ColumnFiltersState {
  return [
    { id: "category", value: search.tab === "all" ? [] : search.tab },
    { id: "language", value: search.language },
    { id: "rendition", value: search.rendition },
    { id: "certification", value: search.certification },
  ].filter(({ value }) => value.length > 0);
}

/** The address is checked again when it is read, so an unknown value never reaches the page. */
export function fromColumnFilters(filters: ColumnFiltersState) {
  function filterValue(columnId: string) {
    return filters.find(({ id }) => id === columnId)?.value;
  }

  return {
    certification: filterValue("certification") ?? [],
    language: filterValue("language") ?? [],
    rendition: filterValue("rendition") ?? [],
    tab: filterValue("category") ?? "all",
  } as Omit<DocumentSearch, "q">;
}
