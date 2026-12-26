import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { FileInputIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { ClientDataTable } from "~/core/ui/components/client-table/client-data-table";
import { ExportMenu } from "~/core/ui/components/export-menu";
import { TablePage } from "~/core/ui/components/list-page";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { PageActions } from "~/core/ui/components/page-toolbar-slots";
import type { TableViews } from "~/core/ui/components/table-toolbar/table-filters";
import { TableToolbar } from "~/core/ui/components/table-toolbar/table-toolbar";

import { ImportProfilesDialog } from "../components/import-profiles-dialog";
import { profileColumns } from "../components/profile-columns";
import { ProfileDialog } from "../components/profile-dialog";
import { PROFILE_READINESS_LABELS, type ProfileReadiness } from "../model/profile-readiness";
import { exportProfilesMutation, profilesQuery } from "../profile.queries";

const routeApi = getRouteApi("/profile");

const views: TableViews = {
  allLabel: "All",
  columnId: "readiness",
  options: [
    { label: PROFILE_READINESS_LABELS.ready, value: "ready" },
    { label: PROFILE_READINESS_LABELS.needs_work, value: "needs_work" },
  ],
};

const initialState = {
  columnVisibility: { fullName: false, headline: false, physicalAddress: false },
  sorting: [{ desc: true, id: "updatedAt" }],
};

export function ProfilesPage() {
  const { data: profiles } = useQuery({
    ...profilesQuery(),
    initialData: routeApi.useLoaderData(),
  });
  const { q, tab } = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const exportProfiles = useMutation(exportProfilesMutation());

  return (
    <TablePage title="Profiles">
      <PageActions>
        <ToolbarIconButton label="Add a profile" onClick={() => setIsAddOpen(true)} type="button">
          <PlusIcon />
        </ToolbarIconButton>
        <ToolbarIconButton
          label="Import profiles"
          onClick={() => setIsImportOpen(true)}
          type="button"
        >
          <FileInputIcon />
        </ToolbarIconButton>
        <ExportMenu
          isExporting={exportProfiles.isPending}
          label="Export the profiles"
          onExport={exportProfiles.mutate}
        />
      </PageActions>
      <ClientDataTable
        columns={profileColumns}
        data={profiles}
        emptyDescription="Create one for each role, language or field you aim for."
        emptyTitle="No profiles"
        filters={tab === "all" ? [] : [{ id: "readiness", value: tab }]}
        getRowId={(profile) => profile.id}
        initialState={initialState}
        onFiltersChange={(filters) =>
          navigate({
            replace: true,
            search: (previous) => ({
              ...previous,
              tab: (filters[0]?.value as ProfileReadiness | undefined) ?? "all",
            }),
          })
        }
        onSearchChange={(nextSearch) =>
          navigate({ replace: true, search: (previous) => ({ ...previous, q: nextSearch }) })
        }
        search={q}
        tableId="profiles"
        toolbar={(props) => (
          <TableToolbar {...props} searchPlaceholder="Search profiles" views={views} />
        )}
      />

      <ProfileDialog onOpenChange={setIsAddOpen} open={isAddOpen} />
      <ImportProfilesDialog onOpenChange={setIsImportOpen} open={isImportOpen} />
    </TablePage>
  );
}
