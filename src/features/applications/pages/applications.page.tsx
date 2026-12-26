import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { InboxIcon, ListFilterIcon, PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "~/core/ui/components/button";
import { EmptyState } from "~/core/ui/components/empty-state";
import { ExportMenu } from "~/core/ui/components/export-menu";
import { PageSearch } from "~/core/ui/components/page-search";
import {
  PageToolbar,
  PageToolbarActions,
  ToolbarIconButton,
} from "~/core/ui/components/page-toolbar";
import {
  PanelPage,
  PanelPageAside,
  PanelPageBody,
  PanelPageContent,
  PanelPageTrigger,
} from "~/core/ui/components/panel-page";
import { PillGroup } from "~/core/ui/components/pill-group";

import type { ApplicationSearch } from "../application.contracts";
import { applicationsQuery, exportApplicationsMutation } from "../application.queries";
import { useApplicationDisplay } from "../application.store";
import { ApplicationDisplayOptions } from "../components/application-display-options";
import { ApplicationFilterChips } from "../components/application-filter-chips";
import { ApplicationFilterMenu } from "../components/application-filter-menu";
import { ApplicationViewToggle } from "../components/application-view-toggle";
import { ApplicationsBoard } from "../components/applications-board";
import { ApplicationsInsights } from "../components/applications-insights";
import { ApplicationsList } from "../components/applications-list";
import { CreateApplicationDialog } from "../components/create-application-dialog";
import { createApplicationsView } from "../model/application-view-model";

const routeApi = getRouteApi("/applications/");

const tabs = [
  { label: "All", value: "all" },
  { label: "Preparing", value: "preparing" },
  { label: "Submitted", value: "submitted" },
] as const;

export function ApplicationsPage() {
  const { data: applications } = useQuery({
    ...applicationsQuery(),
    initialData: routeApi.useLoaderData(),
  });
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const display = useApplicationDisplay();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const exportApplications = useMutation(exportApplicationsMutation());
  const { groups, hiddenCount, scope, visible } = createApplicationsView(
    applications,
    search,
    display,
  );

  function changeSearch(changes: Partial<ApplicationSearch>) {
    void navigate({ replace: true, search: (previous) => ({ ...previous, ...changes }) });
  }

  const filterProps = {
    applications: scope,
    filters: search.filters,
    onChange: (filters: ApplicationSearch["filters"]) => changeSearch({ filters }),
  };

  return (
    <PanelPage isPanelDefaultOpen={false}>
      <PageToolbar>
        <PillGroup
          label="Views"
          onChange={(tab) => changeSearch({ tab })}
          options={tabs.map((tab) => ({
            ...tab,
            count: tab.value === search.tab ? visible.length : undefined,
          }))}
          value={search.tab}
        />
        <div className="flex min-w-28 flex-1 justify-end">
          <PageSearch
            onChange={(q) => changeSearch({ q })}
            onOpenFilters={() => setIsFilterOpen(true)}
            placeholder="Search applications"
            value={search.q}
          />
        </div>
        <PageToolbarActions panel={<PanelPageTrigger name="the insights" />}>
          <ToolbarIconButton
            label="Start an application"
            onClick={() => setIsCreateOpen(true)}
            type="button"
          >
            <PlusIcon />
          </ToolbarIconButton>
          <ExportMenu
            isExporting={exportApplications.isPending}
            label="Export the applications"
            onExport={exportApplications.mutate}
          />
          <ApplicationViewToggle onChange={(view) => changeSearch({ view })} value={search.view} />
          <ApplicationFilterMenu
            {...filterProps}
            onOpenChange={setIsFilterOpen}
            open={isFilterOpen}
            trigger={
              <ToolbarIconButton label="Filter" shortcut={["F"]} type="button">
                <ListFilterIcon />
              </ToolbarIconButton>
            }
          />
          <ApplicationDisplayOptions />
        </PageToolbarActions>
      </PageToolbar>
      <h1 className="sr-only">Applications</h1>
      <PanelPageBody>
        <PanelPageContent>
          <ApplicationFilterChips {...filterProps} />
          {scope.length === 0 ? (
            <EmptyState
              description="Start one from an open opportunity."
              icon={<InboxIcon />}
              title="No applications"
            >
              <Button onClick={() => setIsCreateOpen(true)} size="sm" variant="secondary">
                Start an application
              </Button>
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState
              description={`${hiddenCount} hidden by the search or the filters.`}
              icon={<SearchIcon />}
              title="No results"
            >
              <Button
                onClick={() => changeSearch({ filters: [], q: "" })}
                size="sm"
                variant="secondary"
              >
                Reset filters
              </Button>
            </EmptyState>
          ) : search.view === "board" ? (
            <ApplicationsBoard groups={groups} />
          ) : (
            <ApplicationsList groups={groups} />
          )}
        </PanelPageContent>
        <PanelPageAside>
          <ApplicationsInsights
            applications={visible}
            filters={search.filters}
            onChange={filterProps.onChange}
          />
        </PanelPageAside>
      </PanelPageBody>

      <CreateApplicationDialog onOpenChange={setIsCreateOpen} open={isCreateOpen} />
    </PanelPage>
  );
}
