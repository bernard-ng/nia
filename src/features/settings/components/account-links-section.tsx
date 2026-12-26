import { useMutation, useQuery } from "@tanstack/react-query";
import { LinkIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "~/core/ui/components/confirm-dialog";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import {
  SettingsCard,
  SettingsNote,
  SettingsRow,
  SettingsSection,
} from "~/core/ui/components/settings";
import {
  type AccountLink,
  accountLinksQuery,
  deleteAccountLinkMutation,
} from "~/features/account/account.queries";

import { AccountLinkDialog } from "./account-link-dialog";

type AccountLinksSectionProps = { initialLinks: AccountLink[] };

type LinkDialog = { link: AccountLink; type: "delete" } | { link?: AccountLink; type: "form" };

export function AccountLinksSection({ initialLinks }: AccountLinksSectionProps) {
  const { data: links } = useQuery({ ...accountLinksQuery(), initialData: initialLinks });
  const [dialog, setDialog] = useState<LinkDialog>();
  const deleteLink = useMutation(deleteAccountLinkMutation());

  function closeDialog(open: boolean) {
    if (!open) {
      setDialog(undefined);
    }
  }

  return (
    <SettingsSection
      actions={
        <ToolbarIconButton
          label="Add a link"
          onClick={() => setDialog({ type: "form" })}
          type="button"
        >
          <PlusIcon />
        </ToolbarIconButton>
      }
      count={links.length}
      description="Each profile chooses which of them its resume shows."
      title="Links"
    >
      <SettingsCard>
        {links.map((link) => (
          <SettingsRow
            description={link.url}
            key={link.id}
            label={link.label}
            media={<LinkIcon className="size-4 text-muted-foreground" />}
          >
            <div className="flex items-center gap-1">
              <ToolbarIconButton
                label={`Edit ${link.label}`}
                onClick={() => setDialog({ link, type: "form" })}
                type="button"
                variant="ghost"
              >
                <PencilIcon />
              </ToolbarIconButton>
              <ToolbarIconButton
                className="hover:text-danger-strong"
                label={`Delete ${link.label}`}
                onClick={() => setDialog({ link, type: "delete" })}
                type="button"
                variant="ghost"
              >
                <Trash2Icon />
              </ToolbarIconButton>
            </div>
          </SettingsRow>
        ))}
        {links.length === 0 ? (
          <SettingsNote>No links. Add your LinkedIn, your GitHub or your portfolio.</SettingsNote>
        ) : null}
      </SettingsCard>

      {dialog?.type === "form" ? (
        <AccountLinkDialog link={dialog.link} onOpenChange={closeDialog} open />
      ) : null}
      <ConfirmDialog
        confirmLabel="Delete"
        confirmVariant="destructive"
        description="It also disappears from the profiles that show it."
        onConfirm={async () => {
          if (dialog?.type === "delete") {
            await deleteLink.mutateAsync(dialog.link.id);
          }
        }}
        onOpenChange={closeDialog}
        open={dialog?.type === "delete"}
        title="Delete this link?"
      />
    </SettingsSection>
  );
}
