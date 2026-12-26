import type { ColumnFiltersState } from "@tanstack/react-table";
import { BadgeCheckIcon, FileTextIcon, LanguagesIcon, SearchIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useClientTable } from "~/core/ui/components/client-table/use-client-table";
import { CollapsibleSection } from "~/core/ui/components/collapsible-section";
import {
  DisplayOptionsGroup,
  DisplaySelect,
  DisplaySwitch,
} from "~/core/ui/components/display-options";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { EmptyState } from "~/core/ui/components/empty-state";
import type { TableFacet, TableViews } from "~/core/ui/components/table-toolbar/table-filters";
import { TableToolbar } from "~/core/ui/components/table-toolbar/table-toolbar";

import {
  type DocumentSummary,
  documentLanguageSchema,
  documentRenditionSchema,
} from "../document.contracts";
import { defaultDocumentDisplay, useDocumentDisplay } from "../document.store";
import { type DocumentGrouping, groupDocuments } from "../model/document-groups";
import { DOCUMENT_LANGUAGE_LABELS, DOCUMENT_RENDITION_LABELS } from "../model/document-labels";
import { DocumentCard } from "./document-card";
import { documentColumns } from "./document-columns";

type DocumentsListProps = {
  documents: DocumentSummary[];
  /** What to do when there is no document at all. */
  emptyAction: ReactNode;
  filters: ColumnFiltersState;
  onFiltersChange: (filters: ColumnFiltersState) => void;
  onSearchChange: (search: string) => void;
  search: string;
};

const views: TableViews = {
  allLabel: "All",
  columnId: "category",
  options: [
    { label: "Evidence", value: "Evidence" },
    { label: "Artifacts", value: "Artifact" },
  ],
};

const facets: TableFacet[] = [
  {
    columnId: "language",
    icon: LanguagesIcon,
    options: documentLanguageSchema.options.map((value) => ({
      label: DOCUMENT_LANGUAGE_LABELS[value],
      value,
    })),
    title: "Language",
  },
  {
    columnId: "rendition",
    icon: FileTextIcon,
    options: documentRenditionSchema.options.map((value) => ({
      label: DOCUMENT_RENDITION_LABELS[value],
      value,
    })),
    title: "Rendition",
  },
  {
    columnId: "certification",
    icon: BadgeCheckIcon,
    options: [
      { label: "Certified", value: "certified" },
      { label: "Not certified", value: "standard" },
    ],
    title: "Certification",
  },
];

const groupings: readonly { label: string; value: DocumentGrouping }[] = [
  { label: "Category", value: "category" },
  { label: "Language", value: "language" },
  { label: "Rendition", value: "rendition" },
  { label: "None", value: "none" },
];

const initialState = { sorting: [{ desc: false, id: "name" }] };

/** The documents as cards, with the controls of a table. */
export function DocumentsList({
  documents,
  emptyAction,
  filters,
  onFiltersChange,
  onSearchChange,
  search,
}: DocumentsListProps) {
  const display = useDocumentDisplay();
  const { table, toolbar } = useClientTable({
    columns: documentColumns,
    data: documents,
    filters,
    getRowId: ({ id }) => id,
    initialState,
    isPaginated: false,
    onFiltersChange,
    onSearchChange,
    search,
    tableId: "documents",
  });
  const visibleDocuments = table.getRowModel().rows.map(({ original }) => original);
  const groups = groupDocuments(visibleDocuments, display.grouping, display.showEmptyGroups);

  return (
    <>
      <TableToolbar
        {...toolbar}
        displaySettings={{
          children: (
            <DisplayOptionsGroup>
              <DisplaySelect
                label="Group"
                onChange={(grouping) => display.change({ grouping })}
                options={groupings}
                value={display.grouping}
              />
              <DisplaySwitch
                checked={display.showEmptyGroups}
                label="Show empty groups"
                onChange={(showEmptyGroups) => display.change({ showEmptyGroups })}
              />
            </DisplayOptionsGroup>
          ),
          isCustomized:
            display.grouping !== defaultDocumentDisplay.grouping ||
            display.showEmptyGroups !== defaultDocumentDisplay.showEmptyGroups,
          onReset: display.reset,
        }}
        facets={facets}
        searchPlaceholder="Search documents"
        views={views}
      />
      {documents.length === 0 ? (
        <EmptyState
          description="Upload evidence, translations, resumes and letters to use in your applications."
          icon={<FileTextIcon />}
          title="No documents"
        >
          {emptyAction}
        </EmptyState>
      ) : visibleDocuments.length === 0 ? (
        <EmptyState
          description="Change the search or the filters."
          icon={<SearchIcon />}
          title="No results"
        />
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map((group) => (
            <CollapsibleSection
              count={group.documents.length}
              headingClassName="mb-2 h-7"
              key={group.id}
              title={group.label}
            >
              {group.documents.length > 0 ? (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
                  {group.documents.map((document) => (
                    <DocumentCard
                      document={document}
                      isPropertyVisible={(property) =>
                        table.getColumn(property)?.getIsVisible() ?? true
                      }
                      key={document.id}
                    />
                  ))}
                </ul>
              ) : (
                <EmptyNote>No documents.</EmptyNote>
              )}
            </CollapsibleSection>
          ))}
        </div>
      )}
    </>
  );
}
