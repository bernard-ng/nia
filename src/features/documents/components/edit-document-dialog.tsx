import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { FileTextIcon, LanguagesIcon } from "lucide-react";

import {
  ComposerBody,
  ComposerContent,
  ComposerFooter,
  ComposerProperties,
} from "~/core/ui/components/composer";
import { ComposerTitleField } from "~/core/ui/components/composer-fields";
import { Dialog, DialogTitle } from "~/core/ui/components/dialog";
import { FieldError } from "~/core/ui/components/field";
import { PillField } from "~/core/ui/components/pill-field";
import { SelectPill } from "~/core/ui/components/select-pill";
import { SubmitButton } from "~/core/ui/components/submit-button";

import {
  type DocumentSummary,
  documentLanguageSchema,
  updateDocumentSchema,
} from "../document.contracts";
import { updateDocumentMutation } from "../document.queries";
import {
  DOCUMENT_LANGUAGE_LABELS,
  DOCUMENT_RENDITION_LABELS,
  renditionsOf,
} from "../model/document-labels";
import { CertifiedPill } from "./certified-pill";

type EditDocumentDialogProps = {
  document: DocumentSummary;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export function EditDocumentDialog({ document, onOpenChange, open }: EditDocumentDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent>
        <DialogTitle className="sr-only">Edit document</DialogTitle>
        <EditDocumentForm document={document} onSaved={() => onOpenChange(false)} />
      </ComposerContent>
    </Dialog>
  );
}

type EditDocumentFormProps = { document: DocumentSummary; onSaved: () => void };

function EditDocumentForm({ document, onSaved }: EditDocumentFormProps) {
  const updateDocument = useMutation({ ...updateDocumentMutation(), onSuccess: onSaved });
  const form = useForm({
    defaultValues: {
      category: document.category,
      certified: document.certified,
      id: document.id,
      language: document.language,
      name: document.name,
      rendition: document.rendition,
    },
    onSubmit: ({ value }) => updateDocument.mutate(value),
    validators: { onSubmit: updateDocumentSchema },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ComposerBody>
        <form.Field name="name">
          {(field) => (
            <ComposerTitleField
              autoFocus
              errors={field.state.meta.errors}
              label="Name"
              maxLength={120}
              onChange={field.handleChange}
              placeholder="Document name"
              value={field.state.value}
            />
          )}
        </form.Field>
      </ComposerBody>
      <ComposerProperties>
        <form.Field name="language">
          {(field) => (
            <PillField label="Language">
              <SelectPill
                icon={<LanguagesIcon />}
                labels={DOCUMENT_LANGUAGE_LABELS}
                onChange={field.handleChange}
                options={documentLanguageSchema.options}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="rendition">
          {(field) => (
            <PillField label="Rendition">
              <SelectPill
                icon={<FileTextIcon />}
                labels={DOCUMENT_RENDITION_LABELS}
                onChange={field.handleChange}
                options={renditionsOf(document.category)}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
        <form.Field name="certified">
          {(field) => <CertifiedPill onChange={field.handleChange} value={field.state.value} />}
        </form.Field>
      </ComposerProperties>
      <ComposerFooter>
        {updateDocument.isError ? (
          <FieldError className="mr-auto">Could not save the document. Try again.</FieldError>
        ) : null}
        <SubmitButton isSubmitting={updateDocument.isPending}>Save</SubmitButton>
      </ComposerFooter>
    </form>
  );
}
