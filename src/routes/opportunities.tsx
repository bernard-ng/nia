import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  Building2,
  CheckIcon,
  ChevronRight,
  GraduationCap,
  Languages,
  ListFilter,
  PanelRight,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";

import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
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
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { cn } from "~/core/lib/utils";
import {
  type OpportunityDisplayProperty,
  type OpportunityGrouping,
  type OpportunityOrdering,
  useOpportunityStore,
} from "~/core/store/opportunity-store";
import { OpportunityStatusIcon } from "~/features/opportunities/components/opportunity-status-icon";
import type {
  OpportunityStatus,
  OpportunitySummary,
  OpportunityType,
} from "~/features/workspace/domain/types";
import { getOpportunities } from "~/features/workspace/server/workspace.functions";

const OPPORTUNITY_TABS = ["open", "closed", "all"] as const;
const OPPORTUNITY_STATUSES = ["open", "closed"] as const;
const OPPORTUNITY_TYPES = [
  "job",
  "university",
  "scholarship",
  "fellowship",
  "grant",
  "conference",
  "programme",
] as const;
const OPPORTUNITY_LOCALES = ["en", "fr"] as const;

const opportunitySearchSchema = z.object({
  tab: z.enum(OPPORTUNITY_TABS).catch("open").default("open"),
  status: z.array(z.enum(OPPORTUNITY_STATUSES)).catch([]).default([]),
  type: z.array(z.enum(OPPORTUNITY_TYPES)).catch([]).default([]),
  organization: z.array(z.string().trim().min(1).max(120)).max(30).catch([]).default([]),
  language: z.array(z.enum(OPPORTUNITY_LOCALES)).catch([]).default([]),
});

type OpportunitySearch = z.infer<typeof opportunitySearchSchema>;
type OpportunityFilterType = "status" | "type" | "organization" | "language";

export const Route = createFileRoute("/opportunities")({
  ssr: true,
  validateSearch: opportunitySearchSchema,
  loader: () => getOpportunities(),
  head: () => ({ meta: [{ title: "Opportunities · Nia" }] }),
  component: OpportunitiesPage,
});

const TAB_ITEMS: Array<{ label: string; value: OpportunitySearch["tab"] }> = [
  { label: "Open", value: "open" },
  { label: "Closed", value: "closed" },
  { label: "All opportunities", value: "all" },
];

const TYPE_LABELS: Record<OpportunityType, string> = {
  job: "Job",
  university: "University",
  scholarship: "Scholarship",
  fellowship: "Fellowship",
  grant: "Grant",
  conference: "Conference",
  programme: "Programme",
};

const PROPERTY_CHIPS: Array<{ key: OpportunityDisplayProperty; label: string }> = [
  { key: "description", label: "Description" },
  { key: "status", label: "Status" },
  { key: "type", label: "Type" },
  { key: "organization", label: "Organization" },
  { key: "language", label: "Language" },
  { key: "deadline", label: "Deadline" },
];

function OpportunitiesPage() {
  const initialOpportunities = Route.useLoaderData();
  const loadOpportunities = useServerFn(getOpportunities);
  const { data: opportunities = initialOpportunities } = useQuery({
    queryKey: workspaceQueryKeys.opportunities,
    queryFn: () => loadOpportunities(),
    initialData: initialOpportunities,
  });
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { grouping, ordering, displayProperties } = useOpportunityStore();
  const [showPanel, setShowPanel] = useState(true);
  const displayed = useMemo(() => {
    let list = opportunities.slice();
    if (search.tab !== "all")
      list = list.filter((opportunity) => opportunity.status === search.tab);
    if (search.status.length)
      list = list.filter((opportunity) => search.status.includes(opportunity.status));
    if (search.type.length)
      list = list.filter((opportunity) => search.type.includes(opportunity.type));
    if (search.organization.length)
      list = list.filter((opportunity) => search.organization.includes(opportunity.organization));
    if (search.language.length)
      list = list.filter((opportunity) => search.language.includes(opportunity.sourceLocale));
    if (ordering === "name") list.sort((a, b) => a.title.localeCompare(b.title));
    if (ordering === "deadline") list.sort((a, b) => a.deadline.localeCompare(b.deadline));
    return list;
  }, [opportunities, ordering, search]);
  const groups = useMemo(
    () =>
      grouping === "status"
        ? OPPORTUNITY_STATUSES.map((status) => ({
            status,
            items: displayed.filter((item) => item.status === status),
          })).filter((group) => group.items.length)
        : null,
    [displayed, grouping],
  );
  const showStatus = search.tab === "all";

  return (
    <div className="flex h-full w-full overflow-hidden">
      <div className="h-full min-w-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-background px-6 pb-2 pt-3">
          <div className="flex items-center gap-1.5">
            {TAB_ITEMS.map((item) => (
              <button
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  search.tab === item.value
                    ? "border-transparent bg-accent"
                    : "text-muted-foreground hover:bg-accent/50",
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
            <OpportunitiesFilter opportunities={opportunities} search={search} />
            <OpportunitiesDisplayOptions />
            <Button
              aria-label="Toggle opportunity breakdown"
              onClick={() => setShowPanel((value) => !value)}
              size="xs"
              variant={showPanel ? "secondary" : "ghost"}
            >
              <PanelRight className="size-4" />
            </Button>
          </div>
        </div>
        <OpportunityColumns properties={displayProperties} showStatus={showStatus} />
        {groups
          ? groups.map((group) => (
              <div key={group.status}>
                <div className="flex h-9 items-center gap-2 border-b border-border/40 bg-[color-mix(in_oklab,var(--accent)_30%,var(--container))] px-6 text-sm font-medium">
                  <OpportunityStatusIcon status={group.status} />
                  {group.status === "open" ? "Open" : "Closed"}
                  <span className="text-xs text-muted-foreground">{group.items.length}</span>
                </div>
                {group.items.map((opportunity) => (
                  <OpportunityRow
                    key={opportunity.id}
                    opportunity={opportunity}
                    showStatus={showStatus}
                  />
                ))}
              </div>
            ))
          : displayed.map((opportunity) => (
              <OpportunityRow
                key={opportunity.id}
                opportunity={opportunity}
                showStatus={showStatus}
              />
            ))}
        {displayed.length === 0 && (
          <EmptyState
            className="min-h-64"
            description={
              opportunities.length === 0
                ? "Add a job, programme, grant, fellowship, or other opportunity to begin tracking it."
                : "Adjust or clear the current filters to see more opportunities."
            }
            icon={<GraduationCap />}
            title={
              opportunities.length === 0 ? "No opportunities yet" : "No matching opportunities"
            }
          />
        )}
      </div>
      {showPanel && <OpportunitiesSidePanel opportunities={displayed} />}
    </div>
  );
}

function OpportunitiesFilter({
  opportunities,
  search,
}: {
  opportunities: OpportunitySummary[];
  search: OpportunitySearch;
}) {
  const navigate = useNavigate({ from: Route.fullPath });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<OpportunityFilterType | null>(null);
  const organizations = useMemo(
    () => [...new Set(opportunities.map((item) => item.organization))].sort(),
    [opportunities],
  );
  const count =
    search.status.length + search.type.length + search.organization.length + search.language.length;
  function toggleFilter(type: OpportunityFilterType, id: string) {
    const current = search[type] as string[];
    const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
    void navigate({ replace: true, search: (previous) => ({ ...previous, [type]: next }) });
  }
  function clearFilters() {
    void navigate({
      replace: true,
      search: (previous) => ({ ...previous, status: [], type: [], organization: [], language: [] }),
    });
  }
  const options: Record<OpportunityFilterType, Array<{ id: string; label: string }>> = {
    status: OPPORTUNITY_STATUSES.map((id) => ({ id, label: id === "open" ? "Open" : "Closed" })),
    type: OPPORTUNITY_TYPES.map((id) => ({ id, label: TYPE_LABELS[id] })),
    organization: organizations.map((id) => ({ id, label: id })),
    language: [
      { id: "en", label: "English" },
      { id: "fr", label: "French" },
    ],
  };
  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setActive(null);
      }}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button aria-label="Filter opportunities" className="relative" size="xs" variant="ghost">
          <ListFilter className="size-4" />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-0">
        <Command>
          <CommandInput placeholder={active ? "Filter..." : "Add filter..."} />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            {!active && (
              <CommandGroup>
                <CommandItem onSelect={() => setActive("status")}>
                  <BadgeCheck className="size-4 text-muted-foreground" />
                  Status
                  <ChevronRight className="ml-auto size-3.5 text-muted-foreground" />
                </CommandItem>
                <CommandItem onSelect={() => setActive("type")}>
                  <Tag className="size-4 text-muted-foreground" />
                  Type
                  <ChevronRight className="ml-auto size-3.5 text-muted-foreground" />
                </CommandItem>
                <CommandItem onSelect={() => setActive("organization")}>
                  <Building2 className="size-4 text-muted-foreground" />
                  Organization
                  <ChevronRight className="ml-auto size-3.5 text-muted-foreground" />
                </CommandItem>
                <CommandItem onSelect={() => setActive("language")}>
                  <Languages className="size-4 text-muted-foreground" />
                  Language
                  <ChevronRight className="ml-auto size-3.5 text-muted-foreground" />
                </CommandItem>
                {count > 0 && <CommandItem onSelect={clearFilters}>Clear filters</CommandItem>}
              </CommandGroup>
            )}
            {active && (
              <CommandGroup>
                {options[active].map((option) => (
                  <CommandItem key={option.id} onSelect={() => toggleFilter(active, option.id)}>
                    {active === "status" && (
                      <OpportunityStatusIcon status={option.id as OpportunityStatus} />
                    )}
                    {active === "type" && <Tag className="size-4 text-muted-foreground" />}
                    {active === "organization" && (
                      <Building2 className="size-4 text-muted-foreground" />
                    )}
                    {active === "language" && (
                      <Languages className="size-4 text-muted-foreground" />
                    )}
                    {option.label}
                    {(search[active] as string[]).includes(option.id) && (
                      <CheckIcon className="ml-auto size-3.5" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function OpportunitiesDisplayOptions() {
  const { grouping, ordering, displayProperties, setGrouping, setOrdering, toggleDisplayProperty } =
    useOpportunityStore();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button aria-label="Opportunity display options" size="xs" variant="ghost">
          <SlidersHorizontal className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 flex-col gap-3 p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Grouping</span>
          <Select
            onValueChange={(value) => setGrouping(value as OpportunityGrouping)}
            value={grouping}
          >
            <SelectTrigger className="h-7 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No grouping</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Ordering</span>
          <Select
            onValueChange={(value) => setOrdering(value as OpportunityOrdering)}
            value={ordering}
          >
            <SelectTrigger className="h-7 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="deadline">Deadline</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Display properties</span>
          <div className="flex flex-wrap gap-1.5">
            {PROPERTY_CHIPS.map(({ key, label }) => (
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

function OpportunityColumns({
  showStatus,
  properties,
}: {
  showStatus: boolean;
  properties: Record<OpportunityDisplayProperty, boolean>;
}) {
  return (
    <div className="flex items-center gap-2 border-b px-6 py-1.5 text-xs text-muted-foreground">
      <span className="flex-1">Name</span>
      {showStatus && properties.status && (
        <span className="hidden w-24 shrink-0 md:block">Status</span>
      )}
      {properties.type && <span className="hidden w-28 shrink-0 sm:block">Type</span>}
      {properties.organization && (
        <span className="hidden w-36 shrink-0 lg:block">Organization</span>
      )}
      {properties.language && <span className="hidden w-20 shrink-0 md:block">Language</span>}
      {properties.deadline && <span className="hidden w-24 shrink-0 md:block">Deadline</span>}
    </div>
  );
}

function OpportunityRow({
  opportunity,
  showStatus,
}: {
  opportunity: OpportunitySummary;
  showStatus: boolean;
}) {
  const { displayProperties } = useOpportunityStore();
  return (
    <Link
      className="flex w-full items-center gap-2 border-b border-border/50 px-6 py-2 text-left text-sm transition-colors hover:bg-sidebar/50"
      params={{ opportunityId: opportunity.id }}
      search={{ tab: "overview" }}
      to="/opportunities/$opportunityId"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{opportunity.title}</span>
        {displayProperties.description && (
          <span className="truncate text-xs text-muted-foreground">
            {markdownToPlainText(opportunity.description)}
          </span>
        )}
      </span>
      {showStatus && displayProperties.status && (
        <span className="hidden w-24 shrink-0 items-center gap-1.5 text-xs md:flex">
          <OpportunityStatusIcon status={opportunity.status} />
          {opportunity.status === "open" ? "Open" : "Closed"}
        </span>
      )}
      {displayProperties.type && (
        <span className="hidden w-28 shrink-0 text-xs text-muted-foreground sm:block">
          {TYPE_LABELS[opportunity.type]}
        </span>
      )}
      {displayProperties.organization && (
        <span className="hidden w-36 shrink-0 truncate text-xs text-muted-foreground lg:block">
          {opportunity.organization}
        </span>
      )}
      {displayProperties.language && (
        <span className="hidden w-20 shrink-0 text-xs text-muted-foreground md:block">
          {opportunity.sourceLocale.toUpperCase()}
        </span>
      )}
      {displayProperties.deadline && (
        <span className="hidden w-24 shrink-0 text-xs text-muted-foreground md:block">
          {formatDeadline(opportunity.deadline)}
        </span>
      )}
    </Link>
  );
}

function OpportunitiesSidePanel({ opportunities }: { opportunities: OpportunitySummary[] }) {
  const [tab, setTab] = useState<"organization" | "type" | "language">("organization");
  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const opportunity of opportunities) {
      const key =
        tab === "organization"
          ? opportunity.organization
          : tab === "type"
            ? TYPE_LABELS[opportunity.type]
            : opportunity.sourceLocale === "en"
              ? "English"
              : "French";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [opportunities, tab]);
  return (
    <aside className="hidden h-full w-72 shrink-0 flex-col gap-4 overflow-y-auto border-l bg-container p-4 lg:flex">
      <div className="flex items-center gap-1.5">
        {(
          [
            ["organization", "Organization"],
            ["type", "Type"],
            ["language", "Language"],
          ] as const
        ).map(([key, label]) => (
          <button
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              tab === key
                ? "border-transparent bg-accent"
                : "text-muted-foreground hover:bg-accent/50",
            )}
            key={key}
            onClick={() => setTab(key)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {rows.map((row) => (
          <div
            className="flex items-center gap-2 rounded-md px-1.5 py-1.5 text-sm hover:bg-accent/40"
            key={row.label}
          >
            {tab === "organization" ? (
              <Building2 className="size-4 text-muted-foreground" />
            ) : tab === "type" ? (
              <Tag className="size-4 text-muted-foreground" />
            ) : (
              <Languages className="size-4 text-muted-foreground" />
            )}
            <span className="flex-1 truncate">{row.label}</span>
            <span className="text-xs text-muted-foreground">{row.count}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}

function markdownToPlainText(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^[#>*+-]+\s*/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function formatDeadline(deadline: string) {
  return new Date(`${deadline}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
}
