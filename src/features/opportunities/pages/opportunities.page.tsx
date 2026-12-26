import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Building2Icon, FileInputIcon, LanguagesIcon, PlusIcon, TagIcon } from "lucide-react";
import { useState } from "react";

import { localeOptions } from "~/core/lib/locales";
import { ClientDataTable } from "~/core/ui/components/client-table/client-data-table";
import { ExportMenu } from "~/core/ui/components/export-menu";
import {
  PageToolbar,
  PageToolbarActions,
  ToolbarIconButton,
} from "~/core/ui/components/page-toolbar";
import { TableBarContext } from "~/core/ui/components/page-toolbar-slots";
import {
  PanelPage,
  PanelPageAside,
  PanelPageBody,
  PanelPageContent,
  PanelPageTrigger,
} from "~/core/ui/components/panel-page";
import type { TableFacet, TableViews } from "~/core/ui/components/table-toolbar/table-filters";
import { TableToolbar } from "~/core/ui/components/table-toolbar/table-toolbar";

import { ImportOpportunitiesDialog } from "../components/import-opportunities-dialog";
import { OpportunitiesBreakdown } from "../components/opportunities-breakdown";
import { opportunityColumns } from "../components/opportunity-columns";
import { OpportunityDialog } from "../components/opportunity-dialog";
import { fromColumnFilters, toColumnFilters } from "../model/opportunity-filters";
import { OPPORTUNITY_TYPE_LABELS } from "../model/opportunity-labels";
import { OPPORTUNITY_TYPES } from "../opportunity.contracts";
import { exportOpportunitiesMutation, opportunitiesQuery } from "../opportunity.queries";

const routeApi = getRouteApi("/opportunities");

const views: TableViews = {
  allLabel: "All",
  columnId: "status",
  options: [
    { label: "Open", value: "open" },
    { label: "Closed", value: "closed" },
  ],
};

export function OpportunitiesPage() {
  const { data: opportunities } = useQuery({
    ...opportunitiesQuery(),
    initialData: routeApi.useLoaderData(),
  });
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const exportOpportunities = useMutation(exportOpportunitiesMutation());
  const organizations = [...new Set(opportunities.map(({ organization }) => organization))].sort();
  const facets: TableFacet[] = [
    {
      columnId: "type",
      icon: TagIcon,
      options: OPPORTUNITY_TYPES.map((value) => ({ label: OPPORTUNITY_TYPE_LABELS[value], value })),
      title: "Type",
    },
    {
      columnId: "organization",
      icon: Building2Icon,
      options: organizations.map((value) => ({ label: value, value })),
      title: "Organization",
    },
    {
      columnId: "sourceLocale",
      icon: LanguagesIcon,
      options: [...localeOptions],
      title: "Language",
    },
  ];

  return (
    <TableBarContext value={true}>
      <PanelPage isPanelDefaultOpen={false}>
        <PageToolbar>
          <PageToolbarActions panel={<PanelPageTrigger name="the breakdown" />}>
            <ToolbarIconButton
              label="Add an opportunity"
              onClick={() => setIsAddOpen(true)}
              type="button"
            >
              <PlusIcon />
            </ToolbarIconButton>
            <ToolbarIconButton
              label="Import opportunities"
              onClick={() => setIsImportOpen(true)}
              type="button"
            >
              <FileInputIcon />
            </ToolbarIconButton>
            <ExportMenu
              isExporting={exportOpportunities.isPending}
              label="Export the opportunities"
              onExport={exportOpportunities.mutate}
            />
          </PageToolbarActions>
        </PageToolbar>
        <h1 className="sr-only">Opportunities</h1>
        <PanelPageBody>
          <PanelPageContent>
            <ClientDataTable
              columns={opportunityColumns}
              data={opportunities}
              emptyDescription="Add a job, a grant or a programme to follow it."
              emptyTitle="No opportunities"
              filters={toColumnFilters(search)}
              getRowId={(opportunity) => opportunity.id}
              onFiltersChange={(filters) =>
                navigate({
                  replace: true,
                  search: (previous) => ({ ...previous, ...fromColumnFilters(filters) }),
                })
              }
              onSearchChange={(q) =>
                navigate({ replace: true, search: (previous) => ({ ...previous, q }) })
              }
              search={search.q}
              tableId="opportunities"
              toolbar={(props) => (
                <TableToolbar
                  {...props}
                  facets={facets}
                  searchPlaceholder="Search opportunities"
                  views={views}
                />
              )}
            />
          </PanelPageContent>
          <PanelPageAside>
            <OpportunitiesBreakdown
              opportunities={opportunities.filter(
                ({ status }) => search.tab === "all" || status === search.tab,
              )}
            />
          </PanelPageAside>
        </PanelPageBody>

        <OpportunityDialog onOpenChange={setIsAddOpen} open={isAddOpen} />
        <ImportOpportunitiesDialog onOpenChange={setIsImportOpen} open={isImportOpen} />
      </PanelPage>
    </TableBarContext>
  );
}
