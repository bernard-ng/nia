import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { ComposerContent, ComposerFooter, ComposerHeader } from "~/core/ui/components/composer";
import { Dialog } from "~/core/ui/components/dialog";
import { Dropzone } from "~/core/ui/components/dropzone";
import { FieldError } from "~/core/ui/components/field";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { readProfileArchiveFile } from "../model/profile-archive-file";
import { countArchiveRecords } from "../model/profile-archive-summary";
import { importProfilesMutation } from "../profile.queries";
import type { ProfileArchive } from "../profile-archive.contracts";

type ImportProfilesDialogProps = { onOpenChange: (open: boolean) => void; open: boolean };

export function ImportProfilesDialog({ onOpenChange, open }: ImportProfilesDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent className="sm:max-w-xl">
        <ComposerHeader
          description="Use a JSON file exported from Nia, or one in the format of data.json. Nothing is deleted: records that you already have are updated."
          title="Import profiles"
        />
        <ImportProfilesForm onImported={() => onOpenChange(false)} />
      </ComposerContent>
    </Dialog>
  );
}

function ImportProfilesForm({ onImported }: { onImported: () => void }) {
  // Both show their error in this window.
  const readFile = useMutation({ mutationFn: readProfileArchiveFile });
  const importProfiles = useMutation(importProfilesMutation());
  const archive = readFile.data;

  function chooseFile(file: File | undefined) {
    importProfiles.reset();

    if (file) {
      readFile.mutate(file);
    } else {
      readFile.reset();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();

        if (!archive) {
          return;
        }

        importProfiles.mutate(archive, {
          onSuccess: () => {
            toast.success("Profiles imported");
            onImported();
          },
        });
      }}
    >
      <div className="flex flex-col gap-3 pt-3">
        <Dropzone
          accept=".json"
          description="JSON, up to 2 MB"
          error={readFile.error?.message}
          file={readFile.variables}
          label="Profiles"
          onChange={([file]) => chooseFile(file)}
          onRemove={() => chooseFile(undefined)}
        />
        {archive ? <p className="type-caption px-1.5">{archiveDescription(archive)}</p> : null}
      </div>
      <ComposerFooter>
        {importProfiles.isError ? (
          <FieldError className="mr-auto">Could not import the profiles. Try again.</FieldError>
        ) : null}
        <SubmitButton disabled={!archive} isSubmitting={importProfiles.isPending}>
          Import
        </SubmitButton>
      </ComposerFooter>
    </form>
  );
}

function archiveDescription(archive: ProfileArchive) {
  const counts = countArchiveRecords(archive);
  const { image, name, phoneNumber, physicalAddress } = archive.user;
  const contents = [
    countLabel(counts.profiles, "profile", "profiles"),
    countLabel(counts.experiences, "experience", "experiences"),
    countLabel(counts.items, "career entry", "career entries"),
    countLabel(counts.links, "link", "links"),
  ].join(", ");
  const replaced = [
    name !== undefined && "name",
    phoneNumber !== undefined && "phone number",
    physicalAddress !== undefined && "address",
    image !== undefined && "picture",
  ].filter((detail) => detail !== false);

  return replaced.length > 0
    ? `${contents}. The file also replaces these details of your account: ${replaced.join(", ")}.`
    : `${contents}.`;
}

function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}
