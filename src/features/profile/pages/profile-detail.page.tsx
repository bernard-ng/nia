import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import { DownloadIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { localeOptions } from "~/core/lib/locales";
import { queryKeys } from "~/core/query/query-keys";
import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { DetailDocument, DetailDocumentSection } from "~/core/ui/components/detail-document";
import { EmptyNote } from "~/core/ui/components/empty-note";
import { ExportMenu } from "~/core/ui/components/export-menu";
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

import { ProfileDialog } from "../components/profile-dialog";
import { ProfileExperienceSection } from "../components/profile-experience-section";
import { ProfileItemSections } from "../components/profile-item-sections";
import { ProfileProperties } from "../components/profile-properties";
import { ResumeExportDialog } from "../components/resume-export-dialog";
import { deleteProfileMutation, exportProfilesMutation, profileQuery } from "../profile.queries";

const routeApi = getRouteApi("/profile_/$profileId");

type OpenDialog = "delete" | "edit" | "export";

export function ProfileDetailPage() {
  const loadedProfile = routeApi.useLoaderData();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [locale, setLocale] = useState(loadedProfile.primaryLocale);
  const [openDialog, setOpenDialog] = useState<OpenDialog>();
  const { data } = useQuery({ ...profileQuery(loadedProfile.id), initialData: loadedProfile });
  const profile = data ?? loadedProfile;
  const content = profile.content[locale];
  const exportProfile = useMutation(exportProfilesMutation(loadedProfile.id));
  const deleteProfile = useMutation({
    ...deleteProfileMutation(),
    // Leave first: the record on screen no longer exists.
    onSuccess: async () => {
      await navigate({ to: "/profile" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.profiles });
    },
  });

  usePageLabel(profile.name);

  function dialogProps(dialog: OpenDialog) {
    return {
      onOpenChange: (open: boolean) => setOpenDialog(open ? dialog : undefined),
      open: openDialog === dialog,
    };
  }

  return (
    <PanelPage>
      <PageToolbar>
        <PageBackLink render={<Link to="/profile" />}>Back to profiles</PageBackLink>
        <PillGroup label="Language" onChange={setLocale} options={localeOptions} value={locale} />
        <PageToolbarActions panel={<PanelPageTrigger name="the properties" />}>
          <ToolbarIconButton
            label="Download the resume"
            onClick={() => setOpenDialog("export")}
            type="button"
          >
            <DownloadIcon />
          </ToolbarIconButton>
          <ExportMenu
            isExporting={exportProfile.isPending}
            label="Export the profile"
            onExport={exportProfile.mutate}
          />
          <ToolbarIconButton
            label="Edit profile"
            onClick={() => setOpenDialog("edit")}
            type="button"
          >
            <PencilIcon />
          </ToolbarIconButton>
          <ToolbarIconButton
            className="hover:text-danger-strong"
            label="Delete profile"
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
            description={
              <p className="type-body-muted">
                {content.headline || "No headline in this language."}
              </p>
            }
            title={content.name || profile.name}
          >
            <DetailDocumentSection title="Summary">
              {content.summary ? (
                <p className="type-body whitespace-pre-wrap">{content.summary}</p>
              ) : (
                <EmptyNote>No summary in this language.</EmptyNote>
              )}
            </DetailDocumentSection>
            <ProfileExperienceSection locale={locale} profile={profile} />
            <ProfileItemSections locale={locale} profile={profile} />
          </DetailDocument>
        </PanelPageContent>
        <PanelPageAside>
          <ProfileProperties profile={profile} />
        </PanelPageAside>
      </PanelPageBody>

      <ProfileDialog profile={profile} {...dialogProps("edit")} />
      <ResumeExportDialog profile={profile} {...dialogProps("export")} />
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description="Its applications stay, without a profile. The career library keeps every entry."
        onConfirm={async () => {
          await deleteProfile.mutateAsync(profile.id);
        }}
        title="Delete this profile?"
        {...dialogProps("delete")}
      />
    </PanelPage>
  );
}
