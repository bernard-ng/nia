import type { DataTableColumnDef } from "~/core/ui/components/data-table";

import type { DocumentSummary } from "../document.contracts";

/** What the cards can be sorted and filtered by, and which properties they can hide. */
export const documentColumns: DataTableColumnDef<DocumentSummary>[] = [
  { accessorKey: "name", enableHiding: false, header: "Name" },
  { accessorKey: "category", enableHiding: false, enableSorting: false, header: "Category" },
  { accessorKey: "fileName", enableSorting: false, header: "File name" },
  { accessorKey: "language", enableSorting: false, header: "Language" },
  { accessorKey: "rendition", enableSorting: false, header: "Rendition" },
  {
    accessorFn: ({ certified }) => (certified ? "certified" : "standard"),
    enableSorting: false,
    header: "Certification",
    id: "certification",
  },
  {
    accessorFn: ({ version }) => Number(version.replace(/\D/g, "")) || 0,
    header: "Version",
    id: "version",
  },
  { accessorKey: "updatedAt", header: "Updated" },
];

export type DocumentCardProperty =
  | "certification"
  | "fileName"
  | "language"
  | "rendition"
  | "updatedAt"
  | "version";
