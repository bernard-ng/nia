import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import { LinkIcon, LockIcon, LockOpenIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { copyPageLink } from "~/core/lib/copy-text";
import { todayIsoDay } from "~/core/lib/dates";
import { queryKeys } from "~/core/query/query-keys";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { DetailDocument, DetailDocumentSection } from "~/core/ui/components/detail-document";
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

import { MarkdownContent } from "../components/markdown-content";
import { OpportunityActivity } from "../components/opportunity-activity";
import { OpportunityApplication } from "../components/opportunity-application";
import { OpportunityDialog } from "../components/opportunity-dialog";
import { OpportunityProperties } from "../components/opportunity-properties";
import {
  deleteOpportunityMutation,
  opportunityQuery,
  setOpportunityStatusMutation,
} from "../opportunity.queries";

const routeApi = getRouteApi("/opportunities_/$opportunityId");

const tabs = [
  { label: "Overview", value: "overview" },
  { label: "Application", value: "application" },
  { label: "Activity", value: "activity" },
] as const;

export function OpportunityDetailPage() {
  const loadedDetail = routeApi.useLoaderData();
  const { tab } = routeApi.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<"delete" | "edit">();
  const { data } = useQuery({
    ...opportunityQuery(loadedDetail.opportunity.id),
    initialData: loadedDetail,
  });
  const { application, opportunity } = data ?? loadedDetail;
  const isOpen = opportunity.status === "open";
  const isExpired = opportunity.deadline < todayIsoDay();
  const setStatus = useMutation(setOpportunityStatusMutation());
  const deleteOpportunity = useMutation({
    ...deleteOpportunityMutation(),
    // Leave first: the record on screen no longer exists.
    onSuccess: async () => {
      await navigate({ to: "/opportunities" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.opportunities });
    },
  });

  usePageLabel(opportunity.title);

  return (
    <PanelPage>
      <PageToolbar>
        <PageBackLink render={<Link to="/opportunities" />}>Back to opportunities</PageBackLink>
        <PillGroup
          label="Parts of the opportunity"
          onChange={(nextTab) =>
            navigate({
              params: { opportunityId: opportunity.id },
              replace: true,
              search: { tab: nextTab },
              to: "/opportunities/$opportunityId",
            })
          }
          options={tabs}
          value={tab}
        />
        <PageToolbarActions panel={<PanelPageTrigger name="the properties" />}>
          <ToolbarIconButton label="Copy link" onClick={copyPageLink} type="button">
            <LinkIcon />
          </ToolbarIconButton>
          {isOpen || !isExpired ? (
            <ToolbarIconButton
              disabled={setStatus.isPending}
              label={isOpen ? "Close opportunity" : "Reopen opportunity"}
              onClick={() =>
                setStatus.mutate({ id: opportunity.id, status: isOpen ? "closed" : "open" })
              }
              type="button"
            >
              {isOpen ? <LockIcon /> : <LockOpenIcon />}
            </ToolbarIconButton>
          ) : null}
          <ToolbarIconButton
            label="Edit opportunity"
            onClick={() => setOpenDialog("edit")}
            type="button"
          >
            <PencilIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            className="hover:text-danger-strong"
            label="Delete opportunity"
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
            description={<p className="type-body-muted">{opportunity.organization}</p>}
            title={opportunity.title}
          >
            {tab === "overview" ? (
              <DetailDocumentSection title="Description">
                <MarkdownContent markdown={opportunity.description} />
              </DetailDocumentSection>
            ) : null}
            {tab === "application" ? (
              <DetailDocumentSection title="Application">
                <OpportunityApplication application={application} />
              </DetailDocumentSection>
            ) : null}
            {tab === "activity" ? (
              <DetailDocumentSection title="Activity">
                <OpportunityActivity opportunity={opportunity} />
              </DetailDocumentSection>
            ) : null}
          </DetailDocument>
        </PanelPageContent>
        <PanelPageAside>
          <OpportunityProperties application={application} opportunity={opportunity} />
        </PanelPageAside>
      </PanelPageBody>

      <OpportunityDialog
        onOpenChange={(open) => setOpenDialog(open ? "edit" : undefined)}
        open={openDialog === "edit"}
        opportunity={opportunity}
      />
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description="This cannot be undone. An opportunity with an application cannot be deleted."
        onConfirm={async () => {
          await deleteOpportunity.mutateAsync(opportunity.id);
        }}
        onOpenChange={(open) => setOpenDialog(open ? "delete" : undefined)}
        open={openDialog === "delete"}
        title="Delete this opportunity?"
      />
    </PanelPage>
  );
}
