import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, PanelRight } from "lucide-react";
import { type SetStateAction, useCallback, useEffect, useMemo } from "react";

import { Button } from "~/components/ui/button";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { useApplicationStore } from "~/core/store/application-store";
import { ApplicationDisplayOptions } from "~/features/applications/components/application-display-options";
import {
  ApplicationsFilterBar,
  ApplicationsFilterTrigger,
} from "~/features/applications/components/application-filter-controls";
import { ApplicationsIssuesView } from "~/features/applications/components/application-issues-view";
import { ApplicationsBreakdownPanel } from "~/features/applications/components/applications-breakdown-panel";
import { ApplicationsInsightsPanel } from "~/features/applications/components/applications-insights-panel";
import type { ApplicationFilter } from "~/features/applications/model/application-view-model";
import {
  applyApplicationFilters,
  applyApplicationSearch,
  applyApplicationTab,
  groupApplications,
  sortApplications,
  toApplicationIssues,
} from "~/features/applications/model/application-view-model";
import type { ApplicationStatus } from "~/features/workspace/domain/types";
import {
  applicationFiltersSchema,
  listApplications,
} from "~/features/workspace/server/workspace.functions";

const EMPTY_APPLICATION_SEARCH = {
  q: "",
  tab: "all" as const,
  view: "list" as const,
  filters: [] as ApplicationFilter[],
};

export const Route = createFileRoute("/applications/")({
  ssr: true,
  validateSearch: applicationFiltersSchema,
  loader: () => listApplications({ data: EMPTY_APPLICATION_SEARCH }),
  head: () => ({ meta: [{ title: "Applications · Nia" }] }),
  component: ApplicationsPage,
});

const tabs = [
  { label: "All applications", value: "all" },
  { label: "Preparing", value: "preparing" },
  { label: "Submitted", value: "submitted" },
] as const;

function ApplicationsPage() {
  const initialApplications = Route.useLoaderData();
  const loadApplications = useServerFn(listApplications);
  const { data: loadedApplications = initialApplications } = useQuery({
    queryKey: workspaceQueryKeys.applications,
    queryFn: () => loadApplications({ data: EMPTY_APPLICATION_SEARCH }),
    initialData: initialApplications,
  });
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const storedApplications = useApplicationStore((state) => state.applications);
  const storedSourceKey = useApplicationStore((state) => state.applicationSourceKey);
  const hydrateApplications = useApplicationStore((state) => state.hydrateApplications);
  const moveApplication = useApplicationStore((state) => state.moveApplication);
  const grouping = useApplicationStore((state) => state.grouping);
  const ordering = useApplicationStore((state) => state.ordering);
  const completedApplications = useApplicationStore((state) => state.completedApplications);
  const showEmptyGroups = useApplicationStore((state) => state.showEmptyGroups);
  const displayProperties = useApplicationStore((state) => state.displayProperties);
  const openPanel = useApplicationStore((state) => state.openApplicationPanel);
  const togglePanel = useApplicationStore((state) => state.togglePanel);
  const setCreateApplicationOpen = useApplicationStore((state) => state.setCreateApplicationOpen);

  const loadedIssues = useMemo(() => toApplicationIssues(loadedApplications), [loadedApplications]);
  const sourceKey = useMemo(() => JSON.stringify(loadedApplications), [loadedApplications]);
  const applications = storedSourceKey === sourceKey ? storedApplications : loadedIssues;

  useEffect(() => {
    if (useApplicationStore.getState().applicationSourceKey !== sourceKey)
      hydrateApplications(loadedIssues, sourceKey);
  }, [hydrateApplications, loadedIssues, sourceKey]);

  const tabApplications = useMemo(
    () => applyApplicationTab(applications, search.tab),
    [applications, search.tab],
  );
  const applicationScope = useMemo(
    () =>
      completedApplications === "none"
        ? tabApplications.filter(
            (application) => !["accepted", "rejected", "withdrawn"].includes(application.status),
          )
        : tabApplications,
    [completedApplications, tabApplications],
  );
  const searchedApplications = useMemo(
    () => applyApplicationSearch(applicationScope, search.q),
    [applicationScope, search.q],
  );
  const filteredApplications = useMemo(
    () => applyApplicationFilters(searchedApplications, search.filters),
    [searchedApplications, search.filters],
  );
  const sortedApplications = useMemo(
    () => sortApplications(filteredApplications, ordering),
    [filteredApplications, ordering],
  );
  const groups = useMemo(() => {
    const visibleGroups = groupApplications(sortedApplications, grouping);
    if (!showEmptyGroups) return visibleGroups.filter((group) => group.applications.length > 0);
    const scopeGroups = groupApplications(sortApplications(applicationScope, ordering), grouping);
    return scopeGroups.map((scopeGroup) => ({
      ...scopeGroup,
      applications: visibleGroups.find((group) => group.id === scopeGroup.id)?.applications ?? [],
    }));
  }, [applicationScope, grouping, ordering, showEmptyGroups, sortedApplications]);

  const setFilters = useCallback(
    (update: SetStateAction<ApplicationFilter[]>) => {
      void navigate({
        replace: true,
        search: (previous) => ({
          ...previous,
          filters: typeof update === "function" ? update(previous.filters) : update,
        }),
      });
    },
    [navigate],
  );

  const activeStatusFilter = useMemo(() => {
    const filter = search.filters.find(
      (candidate) => candidate.type === "option" && candidate.columnId === "status",
    );
    return filter?.type === "option" &&
      (filter.operator === "is" || filter.operator === "is any of") &&
      filter.values.length === 1
      ? (filter.values[0] as ApplicationStatus)
      : null;
  }, [search.filters]);

  const setStatusFilter = useCallback(
    (status: ApplicationStatus | null) => {
      setFilters((previous) => {
        const withoutStatus = previous.filter((filter) => filter.columnId !== "status");
        return status
          ? [
              ...withoutStatus,
              { columnId: "status", type: "option", operator: "is", values: [status] },
            ]
          : withoutStatus;
      });
    },
    [setFilters],
  );

  const setSingleFilter = useCallback(
    (filter: ApplicationFilter) => {
      setFilters((previous) => [
        ...previous.filter((candidate) => candidate.columnId !== filter.columnId),
        filter,
      ]);
    },
    [setFilters],
  );

  const filterProps = {
    applications: tabApplications,
    filters: search.filters,
    onFiltersChange: setFilters,
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex h-10 w-full shrink-0 items-center justify-between border-b px-6 py-1.5">
        <div className="flex min-w-0 items-center gap-1">
          {tabs.map((tab) => (
            <button
              className={`inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-medium transition-colors ${search.tab === tab.value ? "border-border bg-accent text-foreground" : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}
              key={tab.value}
              onClick={() => navigate({ search: (previous) => ({ ...previous, tab: tab.value }) })}
              type="button"
            >
              {tab.label}
            </button>
          ))}
          <span className="ml-2 hidden whitespace-nowrap text-sm text-muted-foreground sm:inline">
            {tabApplications.length} applications
          </span>
        </div>
        <div className="flex items-center gap-1">
          <ApplicationsFilterTrigger {...filterProps} />
          <Button
            aria-label="Application insights"
            onClick={() => togglePanel("insights")}
            size="xs"
            variant={openPanel === "insights" ? "secondary" : "ghost"}
          >
            <BarChart3 className="size-4" />
          </Button>
          <Button
            aria-label="Application breakdown"
            onClick={() => togglePanel("breakdown")}
            size="xs"
            variant={openPanel === "breakdown" ? "secondary" : "ghost"}
          >
            <PanelRight className="size-4" />
          </Button>
          <ApplicationDisplayOptions
            onViewChange={(view) => navigate({ search: (previous) => ({ ...previous, view }) })}
            view={search.view}
          />
        </div>
      </div>
      <ApplicationsFilterBar {...filterProps} />
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <div className="h-full min-w-0 flex-1 overflow-hidden">
          <ApplicationsIssuesView
            displayProperties={displayProperties}
            grouping={grouping}
            groups={groups}
            hiddenCount={Math.max(0, applicationScope.length - filteredApplications.length)}
            onClearFilters={() => setFilters([])}
            onCreate={() => setCreateApplicationOpen(true)}
            onMove={moveApplication}
            view={search.view}
          />
        </div>
        {openPanel === "insights" && (
          <aside className="hidden h-full w-[420px] shrink-0 overflow-hidden border-l bg-container lg:block">
            <ApplicationsInsightsPanel
              activeStatusFilter={activeStatusFilter}
              applications={filteredApplications}
              onStatusFilterChange={setStatusFilter}
            />
          </aside>
        )}
        {openPanel === "breakdown" && (
          <aside className="hidden h-full w-80 shrink-0 overflow-hidden border-l bg-container lg:block">
            <ApplicationsBreakdownPanel
              applications={filteredApplications}
              onFilter={setSingleFilter}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
