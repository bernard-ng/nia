import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import { DownloadIcon, ExternalLinkIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { queryKeys } from "~/core/query/query-keys";
import { CardFrame } from "~/core/ui/components/card-frame";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { DetailDocument } from "~/core/ui/components/detail-document";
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

import { DocumentProperties } from "../components/document-properties";
import { EditDocumentDialog } from "../components/edit-document-dialog";
import { FilePreview } from "../components/file-preview";
import { deleteDocumentMutation } from "../document.queries";
import { documentUrl } from "../model/document-files";

const routeApi = getRouteApi("/documents/$documentId");

export function DocumentDetailPage() {
  const document = routeApi.useLoaderData();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<"delete" | "edit">();
  const url = documentUrl(document);
  const deleteDocument = useMutation({
    ...deleteDocumentMutation(),
    // Leave first: the record on screen no longer exists.
    onSuccess: async () => {
      await navigate({ to: "/documents" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.documents });
    },
  });

  usePageLabel(document.name);

  return (
    <PanelPage>
      <PageToolbar>
        <PageBackLink render={<Link to="/documents" />}>Back to documents</PageBackLink>
        <PageToolbarActions panel={<PanelPageTrigger name="the properties" />}>
          <ToolbarIconButton
            label="Open in a new tab"
            nativeButton={false}
            render={
              // biome-ignore lint/a11y/useAnchorContent: the button names the link and puts its icon inside.
              <a href={url} rel="noreferrer" target="_blank" />
            }
          >
            <ExternalLinkIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            label="Download"
            nativeButton={false}
            render={
              // biome-ignore lint/a11y/useAnchorContent: the button names the link and puts its icon inside.
              <a href={`${url}&download=1`} />
            }
          >
            <DownloadIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            label="Edit document"
            onClick={() => setOpenDialog("edit")}
            type="button"
          >
            <PencilIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            className="hover:text-danger-strong"
            label="Delete document"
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
            description={<p className="type-body-muted">{document.fileName}</p>}
            title={document.name}
          >
            <CardFrame className="overflow-hidden">
              <FilePreview
                contentType={document.contentType}
                fileName={document.fileName}
                url={url}
              />
            </CardFrame>
          </DetailDocument>
        </PanelPageContent>
        <PanelPageAside>
          <DocumentProperties document={document} />
        </PanelPageAside>
      </PanelPageBody>

      <EditDocumentDialog
        document={document}
        onOpenChange={(open) => setOpenDialog(open ? "edit" : undefined)}
        open={openDialog === "edit"}
      />
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description="The file is deleted too. This cannot be undone."
        onConfirm={async () => {
          await deleteDocument.mutateAsync({ category: document.category, id: document.id });
        }}
        onOpenChange={(open) => setOpenDialog(open ? "delete" : undefined)}
        open={openDialog === "delete"}
        title="Delete this document?"
      />
    </PanelPage>
  );
}
