import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpDown,
  BadgeCheck,
  CheckCircle2,
  CheckIcon,
  ChevronRight,
  FileText,
  Folder,
  Languages,
  ListFilter,
  Paperclip,
  SlidersHorizontal,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { z } from "zod";

import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "~/components/ui/command";
import { EmptyState } from "~/components/ui/data-state";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { cn } from "~/core/lib/utils";
import {
  type DocumentDisplayProperty,
  type DocumentGrouping,
  useDocumentStore,
} from "~/core/store/document-store";
import { getDocuments } from "~/features/workspace/server/workspace.functions";

const DOCUMENT_TABS = ["all", "Evidence", "Artifact"] as const;
const DOCUMENT_CATEGORIES = ["Evidence", "Artifact"] as const;
const DOCUMENT_LANGUAGES = ["EN", "FR"] as const;
const DOCUMENT_RENDITIONS = [
  "Original",
  "Certified translation",
  "Resume",
  "Motivation letter",
] as const;
const DOCUMENT_CERTIFICATIONS = ["certified", "standard"] as const;
const DOCUMENT_SORTS = [
  "name-asc",
  "name-desc",
  "updated-desc",
  "updated-asc",
  "version-desc",
  "version-asc",
] as const;

const documentsSearchSchema = z.object({
  tab: z.enum(DOCUMENT_TABS).catch("all").default("all"),
  category: z.array(z.enum(DOCUMENT_CATEGORIES)).catch([]).default([]),
  language: z.array(z.enum(DOCUMENT_LANGUAGES)).catch([]).default([]),
  rendition: z.array(z.enum(DOCUMENT_RENDITIONS)).catch([]).default([]),
  certification: z.array(z.enum(DOCUMENT_CERTIFICATIONS)).catch([]).default([]),
  sort: z.enum(DOCUMENT_SORTS).catch("name-asc").default("name-asc"),
});

type DocumentSearch = z.infer<typeof documentsSearchSchema>;
type DocumentFilterType = "category" | "language" | "rendition" | "certification" | "sort";
type DocumentRecord = Awaited<ReturnType<typeof getDocuments>>[number];

export const Route = createFileRoute("/documents/")({
  ssr: true,
  validateSearch: documentsSearchSchema,
  loader: () => getDocuments(),
  head: () => ({ meta: [{ title: "Documents · Nia" }] }),
  component: DocumentsPage,
});

const TAB_ITEMS: Array<{ value: DocumentSearch["tab"]; label: string }> = [
  { value: "all", label: "All documents" },
  { value: "Evidence", label: "Evidence" },
  { value: "Artifact", label: "Artifacts" },
];

const DISPLAY_PROPERTIES: Array<{ key: DocumentDisplayProperty; label: string }> = [
  { key: "fileName", label: "File name" },
  { key: "language", label: "Language" },
  { key: "rendition", label: "Rendition" },
  { key: "certification", label: "Certification" },
  { key: "version", label: "Version" },
  { key: "updated", label: "Updated" },
];

function DocumentsPage() {
  const initialDocuments = Route.useLoaderData();
  const loadDocuments = useServerFn(getDocuments);
  const { data: documents = initialDocuments } = useQuery({
    queryKey: workspaceQueryKeys.documents,
    queryFn: () => loadDocuments(),
    initialData: initialDocuments,
  });
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { grouping, showEmptyGroups } = useDocumentStore();
  const displayed = useMemo(() => {
    let list = documents.slice();
    if (search.tab !== "all") list = list.filter((document) => document.category === search.tab);
    if (search.category.length)
      list = list.filter((document) => search.category.includes(document.category));
    if (search.language.length)
      list = list.filter((document) => search.language.includes(document.language));
    if (search.rendition.length)
      list = list.filter((document) => search.rendition.includes(document.rendition));
    if (search.certification.length)
      list = list.filter((document) =>
        search.certification.includes(document.certified ? "certified" : "standard"),
      );
    list.sort((a, b) => {
      if (search.sort === "name-desc") return b.name.localeCompare(a.name);
      if (search.sort === "updated-desc") return b.updatedAt.localeCompare(a.updatedAt);
      if (search.sort === "updated-asc") return a.updatedAt.localeCompare(b.updatedAt);
      if (search.sort === "version-desc")
        return versionNumber(b.version) - versionNumber(a.version);
      if (search.sort === "version-asc") return versionNumber(a.version) - versionNumber(b.version);
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [documents, search]);

  const groups = useMemo(
    () => buildGroups(displayed, grouping, showEmptyGroups),
    [displayed, grouping, showEmptyGroups],
  );

  return (
    <div className="flex h-full w-full overflow-hidden">
      <div className="h-full min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-background px-6 pb-2 pt-3">
          <div className="flex items-center gap-1">
            {TAB_ITEMS.map((item) => (
              <button
                className={cn(
                  "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  search.tab === item.value
                    ? "border-transparent bg-accent text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
                key={item.value}
                onClick={() =>
                  navigate({ search: (previous) => ({ ...previous, tab: item.value }) })
                }
                type="button"
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <DocumentsFilter documents={documents} search={search} />
            <DocumentsDisplayOptions search={search} />
          </div>
        </div>
        <div className="px-6 pb-8 pt-3">
          {displayed.length > 0 && grouping === "none" && <DocumentGrid documents={displayed} />}
          {displayed.length > 0 && grouping !== "none" && (
            <div className="space-y-7">
              {groups.map((group) => (
                <section key={group.id}>
                  <div className="mb-2 flex h-8 items-center gap-2 text-sm">
                    <Folder className="size-4 text-muted-foreground" />
                    <h2 className="font-medium">{group.label}</h2>
                    <span className="text-xs text-muted-foreground">{group.documents.length}</span>
                  </div>
                  <DocumentGrid documents={group.documents} />
                </section>
              ))}
            </div>
          )}
          {displayed.length === 0 && (
            <EmptyState
              className="min-h-64"
              description={
                documents.length === 0
                  ? "Upload evidence, translations, resumes, and motivation letters to use in your applications."
                  : "Adjust or clear the current filters to see more documents."
              }
              icon={<FileText />}
              title={documents.length === 0 ? "No documents yet" : "No matching documents"}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function DocumentsFilter({
  search,
  documents,
}: {
  search: DocumentSearch;
  documents: readonly DocumentRecord[];
}) {
  const navigate = useNavigate({ from: Route.fullPath });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<DocumentFilterType | null>(null);
  const count =
    search.category.length +
    search.language.length +
    search.rendition.length +
    search.certification.length;
  const renditionOptions = [...new Set(documents.map((document) => document.rendition))]
    .sort()
    .map((id) => ({ id, label: id }));
  const options: Record<
    Exclude<DocumentFilterType, "sort">,
    Array<{ id: string; label: string }>
  > = {
    category: [
      { id: "Evidence", label: "Evidence" },
      { id: "Artifact", label: "Artifact" },
    ],
    language: [
      { id: "EN", label: "English" },
      { id: "FR", label: "French" },
    ],
    rendition: renditionOptions,
    certification: [
      { id: "certified", label: "Certified" },
      { id: "standard", label: "Not certified" },
    ],
  };
  function toggle(type: Exclude<DocumentFilterType, "sort">, id: string) {
    const current = search[type] as string[];
    const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
    void navigate({ replace: true, search: (previous) => ({ ...previous, [type]: next }) });
  }
  function setSort(sort: DocumentSearch["sort"]) {
    void navigate({ replace: true, search: (previous) => ({ ...previous, sort }) });
  }
  function clear() {
    void navigate({
      replace: true,
      search: (previous) => ({
        ...previous,
        category: [],
        language: [],
        rendition: [],
        certification: [],
      }),
    });
  }
  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setActive(null);
      }}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button className="relative" size="xs" variant="ghost">
          <ListFilter className="size-4" />
          <span className="ml-1 hidden sm:inline">Filter</span>
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        {active === null ? (
          <Command>
            <CommandList>
              <CommandGroup>
                <FilterMenuItem
                  count={search.category.length}
                  icon={<Folder />}
                  label="Category"
                  onSelect={() => setActive("category")}
                />
                <FilterMenuItem
                  count={search.language.length}
                  icon={<Languages />}
                  label="Language"
                  onSelect={() => setActive("language")}
                />
                <FilterMenuItem
                  count={search.rendition.length}
                  icon={<FileText />}
                  label="Rendition"
                  onSelect={() => setActive("rendition")}
                />
                <FilterMenuItem
                  count={search.certification.length}
                  icon={<BadgeCheck />}
                  label="Certification"
                  onSelect={() => setActive("certification")}
                />
                <FilterMenuItem
                  count={0}
                  icon={<ArrowUpDown />}
                  label="Sort by"
                  onSelect={() => setActive("sort")}
                />
              </CommandGroup>
              {count > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem onSelect={clear}>Clear all filters</CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        ) : active === "sort" ? (
          <Command>
            <FilterBackHeader label="Sort by" onBack={() => setActive(null)} />
            <CommandList>
              <CommandGroup heading="Name">
                <SortItem
                  active={search.sort === "name-asc"}
                  label="A → Z"
                  onSelect={() => setSort("name-asc")}
                />
                <SortItem
                  active={search.sort === "name-desc"}
                  label="Z → A"
                  onSelect={() => setSort("name-desc")}
                />
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Updated">
                <SortItem
                  active={search.sort === "updated-desc"}
                  label="Newest to oldest"
                  onSelect={() => setSort("updated-desc")}
                />
                <SortItem
                  active={search.sort === "updated-asc"}
                  label="Oldest to newest"
                  onSelect={() => setSort("updated-asc")}
                />
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Version">
                <SortItem
                  active={search.sort === "version-desc"}
                  label="Highest to lowest"
                  onSelect={() => setSort("version-desc")}
                />
                <SortItem
                  active={search.sort === "version-asc"}
                  label="Lowest to highest"
                  onSelect={() => setSort("version-asc")}
                />
              </CommandGroup>
            </CommandList>
          </Command>
        ) : (
          <Command>
            <FilterBackHeader
              label={active[0].toUpperCase() + active.slice(1)}
              onBack={() => setActive(null)}
            />
            <CommandInput placeholder={`Search ${active}…`} />
            <CommandList>
              <CommandEmpty>No results.</CommandEmpty>
              <CommandGroup>
                {options[active].map((option) => (
                  <CommandItem
                    className="flex items-center justify-between"
                    key={option.id}
                    onSelect={() => toggle(active, option.id)}
                    value={`${option.id} ${option.label}`}
                  >
                    <span className="flex items-center gap-2">
                      {active === "category" ? (
                        <Folder className="size-4" />
                      ) : active === "language" ? (
                        <Languages className="size-4" />
                      ) : active === "certification" ? (
                        <BadgeCheck className="size-4" />
                      ) : (
                        <FileText className="size-4" />
                      )}
                      {option.label}
                    </span>
                    {(search[active] as string[]).includes(option.id) && (
                      <CheckIcon className="size-4" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}

function DocumentsDisplayOptions({ search }: { search: DocumentSearch }) {
  const navigate = useNavigate({ from: Route.fullPath });
  const {
    grouping,
    showEmptyGroups,
    displayProperties,
    setGrouping,
    setShowEmptyGroups,
    toggleDisplayProperty,
  } = useDocumentStore();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button aria-label="Document display options" size="xs" variant="ghost">
          <SlidersHorizontal className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[380px] flex-col gap-3 p-3">
        <OptionRow label="Grouping">
          <Select
            onValueChange={(value) => setGrouping(value as DocumentGrouping)}
            value={grouping}
          >
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="category">Category</SelectItem>
              <SelectItem value="language">Language</SelectItem>
              <SelectItem value="rendition">Rendition</SelectItem>
              <SelectItem value="none">No grouping</SelectItem>
            </SelectContent>
          </Select>
        </OptionRow>
        <OptionRow label="Ordering">
          <Select
            onValueChange={(value) =>
              navigate({
                replace: true,
                search: (previous) => ({ ...previous, sort: value as DocumentSearch["sort"] }),
              })
            }
            value={search.sort}
          >
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name-asc">Name</SelectItem>
              <SelectItem value="updated-desc">Recently updated</SelectItem>
              <SelectItem value="updated-asc">Oldest updated</SelectItem>
              <SelectItem value="version-desc">Version</SelectItem>
            </SelectContent>
          </Select>
        </OptionRow>
        <div className="-mx-3 border-t" />
        <OptionRow label="Show empty groups">
          <Switch checked={showEmptyGroups} onCheckedChange={setShowEmptyGroups} />
        </OptionRow>
        <div className="-mx-3 border-t" />
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">Display properties</span>
          <div className="flex flex-wrap gap-1.5">
            {DISPLAY_PROPERTIES.map(({ key, label }) => (
              <button
                className={cn(
                  "rounded-md border px-2 py-0.5 text-xs transition-colors",
                  displayProperties[key]
                    ? "border-transparent bg-accent"
                    : "text-muted-foreground hover:bg-accent/50",
                )}
                key={key}
                onClick={() => toggleDisplayProperty(key)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function DocumentGrid({ documents }: { documents: readonly DocumentRecord[] }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
      {documents.map((document) => (
        <DocumentCard document={document} key={document.id} />
      ))}
    </div>
  );
}

function DocumentCard({ document }: { document: DocumentRecord }) {
  const properties = useDocumentStore((state) => state.displayProperties);
  return (
    <Link
      className="group min-w-0 rounded-lg border bg-container p-2 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      params={{ documentId: document.id }}
      to="/documents/$documentId"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border bg-accent/25">
        <DocumentThumbnail document={document} />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold uppercase shadow-sm">
          <Paperclip className="size-3" />
          {fileExtension(document.fileName, document.contentType)}
        </span>
        {properties.certification && document.certified && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-green-600 shadow-sm dark:text-green-400">
            <CheckCircle2 className="size-3" />
            Certified
          </span>
        )}
      </div>
      <div className="min-w-0 px-1 pb-1 pt-2">
        <p className="truncate text-sm font-medium" title={document.name}>
          {document.name}
        </p>
        {properties.fileName && (
          <p className="truncate text-[11px] text-muted-foreground" title={document.fileName}>
            {document.fileName}
          </p>
        )}
        <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          {properties.language && <span>{document.language}</span>}
          {properties.rendition && <span className="truncate">{document.rendition}</span>}
          {properties.version && <span className="ml-auto shrink-0">{document.version}</span>}
          {properties.updated && <span className="shrink-0">{formatDate(document.updatedAt)}</span>}
        </div>
      </div>
    </Link>
  );
}

function DocumentThumbnail({ document }: { document: DocumentRecord }) {
  const previewUrl = `/api/documents/${document.id}?category=${document.category}`;
  if (document.contentType === "application/pdf")
    return (
      <iframe
        className="pointer-events-none size-full bg-white"
        src={`${previewUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
        tabIndex={-1}
        title={`First page of ${document.name}`}
      />
    );
  if (document.contentType.startsWith("image/"))
    return (
      <img
        alt=""
        className="size-full object-cover transition-transform group-hover:scale-[1.02]"
        src={previewUrl}
      />
    );
  return (
    <FileText className="size-14 text-muted-foreground/45 transition-transform group-hover:scale-105" />
  );
}

function FilterMenuItem({
  label,
  icon,
  count,
  onSelect,
}: {
  label: string;
  icon: ReactNode;
  count: number;
  onSelect: () => void;
}) {
  return (
    <CommandItem className="flex items-center justify-between" onSelect={onSelect}>
      <span className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="flex items-center">
        {count > 0 && <span className="mr-1 text-xs text-muted-foreground">{count}</span>}
        <ChevronRight className="size-4" />
      </span>
    </CommandItem>
  );
}
function FilterBackHeader({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <div className="flex items-center border-b p-2">
      <Button className="size-6" onClick={onBack} size="icon" variant="ghost">
        <ChevronRight className="size-4 rotate-180" />
      </Button>
      <span className="ml-2 font-medium">{label}</span>
    </div>
  );
}
function SortItem({
  label,
  active,
  onSelect,
}: {
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem className="flex items-center justify-between" onSelect={onSelect}>
      {label}
      {active && <CheckIcon className="size-4" />}
    </CommandItem>
  );
}
function OptionRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      {children}
    </div>
  );
}

function buildGroups(documents: DocumentRecord[], grouping: DocumentGrouping, showEmpty: boolean) {
  const definitions =
    grouping === "category"
      ? DOCUMENT_CATEGORIES.map((id) => ({ id, label: id }))
      : grouping === "language"
        ? DOCUMENT_LANGUAGES.map((id) => ({ id, label: id === "EN" ? "English" : "French" }))
        : grouping === "rendition"
          ? DOCUMENT_RENDITIONS.map((id) => ({ id, label: id }))
          : [];
  return definitions
    .map((definition) => ({
      ...definition,
      documents: documents.filter((document) =>
        grouping === "category"
          ? document.category === definition.id
          : grouping === "language"
            ? document.language === definition.id
            : document.rendition === definition.id,
      ),
    }))
    .filter((group) => showEmpty || group.documents.length);
}
function versionNumber(version: string) {
  return Number(version.replace(/\D/g, "")) || 0;
}
function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" });
}
function fileExtension(fileName: string, contentType: string) {
  const extension = fileName.split(".").pop();
  if (extension && extension !== fileName) return extension.slice(0, 5);
  return contentType.split("/").pop()?.slice(0, 5) || "file";
}
