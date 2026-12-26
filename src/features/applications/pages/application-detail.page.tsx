import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import { LinkIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { copyPageLink } from "~/core/lib/copy-text";
import { queryKeys } from "~/core/query/query-keys";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { DetailDocument, DetailDocumentSection } from "~/core/ui/components/detail-document";
import { EmptyNote } from "~/core/ui/components/empty-note";
import {
  PageBackLink,
  PageToolbar,
  PageToolbarActions,
  ToolbarIconButton,
} from "~/core/ui/components/page-toolbar";
import { usePageLabel } from "~/core/ui/components/page-toolbar-slots";
import {
  PanelPage,
  PanelPageAside,
  PanelPageBody,
  PanelPageContent,
  PanelPageTrigger,
} from "~/core/ui/components/panel-page";
import { PillGroup } from "~/core/ui/components/pill-group";

import { applicationQuery, deleteApplicationMutation } from "../application.queries";
import { AddRequirementDialog } from "../components/add-requirement-dialog";
import { ApplicationProperties } from "../components/application-properties";
import { ApplicationTimeline } from "../components/application-timeline";
import { EditApplicationDialog } from "../components/edit-application-dialog";
import { RequirementList } from "../components/requirement-list";

const routeApi = getRouteApi("/applications/$applicationId");

const tabs = [
  { label: "Overview", value: "overview" },
  { label: "Requirements", value: "requirements" },
  { label: "Activity", value: "activity" },
] as const;

type OpenDialog = "delete" | "edit" | "requirement";

export function ApplicationDetailPage() {
  const { application: loadedApplication, profiles } = routeApi.useLoaderData();
  const { tab } = routeApi.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<OpenDialog>();
  const { data } = useQuery({
    ...applicationQuery(loadedApplication.id),
    initialData: loadedApplication,
  });
  const application = data ?? loadedApplication;
  const deleteApplication = useMutation({
    ...deleteApplicationMutation(),
    // Leave first: the record on screen no longer exists.
    onSuccess: async () => {
      await navigate({ to: "/applications" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.applications });
    },
  });

  usePageLabel(application.title);

  function dialogProps(dialog: OpenDialog) {
    return {
      onOpenChange: (open: boolean) => setOpenDialog(open ? dialog : undefined),
      open: openDialog === dialog,
    };
  }

  const requirements = (
    <DetailDocumentSection
      actions={
        <ToolbarIconButton
          label="Add a requirement"
          onClick={() => setOpenDialog("requirement")}
          type="button"
          variant="ghost"
        >
          <PlusIcon />
        </ToolbarIconButton>
      }
      count={application.requirements.length}
      title="Requirements"
    >
      <RequirementList applicationId={application.id} requirements={application.requirements} />
    </DetailDocumentSection>
  );

  return (
    <PanelPage>
      <PageToolbar>
        <PageBackLink render={<Link to="/applications" />}>Back to applications</PageBackLink>
        <PillGroup
          label="Parts of the application"
          onChange={(nextTab) =>
            navigate({
              params: { applicationId: application.id },
              replace: true,
              search: { tab: nextTab },
              to: "/applications/$applicationId",
            })
          }
          options={tabs}
          value={tab}
        />
        <PageToolbarActions panel={<PanelPageTrigger name="the properties" />}>
          <ToolbarIconButton label="Copy link" onClick={copyPageLink} type="button">
            <LinkIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            label="Edit application"
            onClick={() => setOpenDialog("edit")}
            type="button"
          >
            <PencilIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            className="hover:text-danger-strong"
            label="Delete application"
            onClick={() => setOpenDialog("delete")}
            type="button"
          >
            <Trash2Icon />
          </ToolbarIconButton>
        </PageToolbarActions>
      </PageToolbar>
      <PanelPageBody>
        <PanelPageContent>
          <DetailDocument
            description={<p className="type-body-muted">{application.organization}</p>}
            title={application.title}
          >
            {tab === "overview" ? (
              <>
                <DetailDocumentSection title="Next action">
                  {application.nextAction ? (
                    <p className="type-body">{application.nextAction}</p>
                  ) : (
                    <EmptyNote>No next action.</EmptyNote>
                  )}
                </DetailDocumentSection>
                {requirements}
                {application.notes ? (
                  <DetailDocumentSection title="Notes">
                    <p className="type-body whitespace-pre-wrap">{application.notes}</p>
                  </DetailDocumentSection>
                ) : null}
              </>
            ) : null}
            {tab === "requirements" ? requirements : null}
            {tab === "activity" ? (
              <DetailDocumentSection title="Activity">
                <ApplicationTimeline events={application.timeline} />
              </DetailDocumentSection>
            ) : null}
          </DetailDocument>
        </PanelPageContent>
        <PanelPageAside>
          <ApplicationProperties application={application} />
        </PanelPageAside>
      </PanelPageBody>

      <AddRequirementDialog applicationId={application.id} {...dialogProps("requirement")} />
      <EditApplicationDialog
        application={application}
        profiles={profiles}
        {...dialogProps("edit")}
      />
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description="Its requirements and its history are deleted too. This cannot be undone."
        onConfirm={async () => {
          await deleteApplication.mutateAsync(application.id);
        }}
        title="Delete this application?"
        {...dialogProps("delete")}
      />
    </PanelPage>
  );
}
