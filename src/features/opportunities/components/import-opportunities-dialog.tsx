import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { TABLE_FILE_EXTENSIONS } from "~/core/lib/files/table-file";
import { CardList, CardListRow } from "~/core/ui/components/card-list";
import { ComposerContent, ComposerFooter, ComposerHeader } from "~/core/ui/components/composer";
import { Dialog } from "~/core/ui/components/dialog";
import { Dropzone } from "~/core/ui/components/dropzone";
import { FieldError } from "~/core/ui/components/field";
import { SubmitButton } from "~/core/ui/components/submit-button";

import { type OpportunityImport, readOpportunityFile } from "../model/opportunity-import";
import { importOpportunitiesMutation } from "../opportunity.queries";

type ImportOpportunitiesDialogProps = { onOpenChange: (open: boolean) => void; open: boolean };

export function ImportOpportunitiesDialog({ onOpenChange, open }: ImportOpportunitiesDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent className="sm:max-w-xl">
        <ComposerHeader
          description="The first row names the columns: Title, Organization, Deadline, Location and Description, then Type, Language and Status if you have them."
          title="Import opportunities"
        />
        <ImportOpportunitiesForm onImported={() => onOpenChange(false)} />
      </ComposerContent>
    </Dialog>
  );
}

function ImportOpportunitiesForm({ onImported }: { onImported: () => void }) {
  // Both show their error in this window.
  const readFile = useMutation({ mutationFn: readOpportunityFile });
  const importOpportunities = useMutation(importOpportunitiesMutation());
  const opportunities = readFile.data?.opportunities ?? [];

  function chooseFile(file: File | undefined) {
    importOpportunities.reset();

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
        importOpportunities.mutate(opportunities, {
          onSuccess: (result) => {
            toast.success(resultMessage(result));
            onImported();
          },
        });
      }}
    >
      <div className="flex flex-col gap-3 pt-3">
        <Dropzone
          accept={TABLE_FILE_EXTENSIONS}
          description="CSV or Excel (.xlsx), up to 2 MB"
          error={readFile.error?.message}
          file={readFile.variables}
          label="Opportunities"
          onChange={([file]) => chooseFile(file)}
          onRemove={() => chooseFile(undefined)}
        />
        {readFile.data ? <ImportPreview {...readFile.data} /> : null}
      </div>
      <ComposerFooter>
        {importOpportunities.isError ? (
          <FieldError className="mr-auto">
            Could not import the opportunities. Try again.
          </FieldError>
        ) : null}
        <SubmitButton
          disabled={opportunities.length === 0}
          isSubmitting={importOpportunities.isPending}
        >
          {opportunities.length > 0 ? `Import ${countLabel(opportunities.length)}` : "Import"}
        </SubmitButton>
      </ComposerFooter>
    </form>
  );
}

function ImportPreview({ opportunities, rejectedRows }: OpportunityImport) {
  return (
    <>
      <p className="type-caption px-1.5">
        {opportunities.length > 0
          ? `${countLabel(opportunities.length)} can be imported. Those you already have are left out.`
          : "No row can be imported."}
        {rejectedRows.length > 0 ? " The rows below will not be imported." : ""}
      </p>
      {rejectedRows.length > 0 ? (
        <CardList aria-label="Rows with an error" className="max-h-56 overflow-y-auto">
          {rejectedRows.map(({ message, row }) => (
            <CardListRow key={row}>
              <span className="shrink-0 font-medium text-sm tabular-nums">Row {row}</span>
              <span className="type-caption min-w-0">{message}</span>
            </CardListRow>
          ))}
        </CardList>
      ) : null}
    </>
  );
}

function countLabel(count: number) {
  return `${count} ${count === 1 ? "opportunity" : "opportunities"}`;
}

function resultMessage({ added, skipped }: { added: number; skipped: number }) {
  return skipped > 0
    ? `${countLabel(added)} added, ${skipped} already there`
    : `${countLabel(added)} added`;
}
