import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { EyeIcon, FileArchiveIcon, FileTextIcon, LanguagesIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { CardList, CardListRow } from "~/core/ui/components/card-list";
import {
  ComposerContent,
  ComposerFooter,
  ComposerHeader,
  ComposerProperties,
} from "~/core/ui/components/composer";
import { Dialog } from "~/core/ui/components/dialog";
import { Dropzone } from "~/core/ui/components/dropzone";
import { FieldError } from "~/core/ui/components/field";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { PillField } from "~/core/ui/components/pill-field";
import { SelectPill } from "~/core/ui/components/select-pill";
import { StackedCell } from "~/core/ui/components/stacked-cell";
import { SubmitButton } from "~/core/ui/components/submit-button";
import { formatFileSize } from "~/core/ui/lib/format";

import {
  documentCategorySchema,
  documentContentTypeSchema,
  documentLanguageSchema,
  uploadDocumentSchema,
} from "../document.contracts";
import { uploadDocumentMutation } from "../document.queries";
import {
  ACCEPTED_FILE_EXTENSIONS,
  MAX_FILES,
  fileToBase64,
  isAcceptedFile,
  mergeFiles,
  nameFromFile,
} from "../model/document-files";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_LANGUAGE_LABELS,
  DOCUMENT_RENDITION_LABELS,
  renditionsOf,
} from "../model/document-labels";
import { CertifiedPill } from "./certified-pill";
import { LocalFilePreview } from "./local-file-preview";

type UploadDocumentDialogProps = { onOpenChange: (open: boolean) => void; open: boolean };

export function UploadDocumentDialog({ onOpenChange, open }: UploadDocumentDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <ComposerContent className="sm:max-w-xl">
        <ComposerHeader
          description="The properties below apply to every file of this upload."
          title="Upload documents"
        />
        <UploadDocumentForm onUploaded={() => onOpenChange(false)} />
      </ComposerContent>
    </Dialog>
  );
}

const uploadFormSchema = uploadDocumentSchema
  .pick({ category: true, certified: true, language: true, rendition: true })
  .extend({ files: z.array(z.file()).min(1, "Choose at least one file.").max(MAX_FILES) });

const defaultValues: z.infer<typeof uploadFormSchema> = {
  category: "Evidence",
  certified: false,
  files: [],
  language: "EN",
  rendition: "Original",
};

function UploadDocumentForm({ onUploaded }: { onUploaded: () => void }) {
  const [rejectedFile, setRejectedFile] = useState<string>();
  const [previewedFile, setPreviewedFile] = useState<File>();
  const uploadDocument = useMutation(uploadDocumentMutation());
  const form = useForm({
    defaultValues,
    onSubmit: async ({ formApi, value: { files, ...properties } }) => {
      try {
        for (const file of files) {
          await uploadDocument.mutateAsync({
            ...properties,
            base64: await fileToBase64(file),
            byteSize: file.size,
            contentType: documentContentTypeSchema.parse(file.type),
            fileName: file.name,
            name: nameFromFile(file.name),
          });
          // After a failure, a second try must not send again what is already stored.
          formApi.setFieldValue("files", (current) => current.filter((item) => item !== file));
        }
      } catch {
        // The form shows the error of the mutation.
        return;
      }

      onUploaded();
    },
    validators: { onSubmit: uploadFormSchema },
  });

  function addFiles(added: File[]) {
    const rejected = added.find((file) => !isAcceptedFile(file));
    setRejectedFile(rejected?.name);
    form.setFieldValue("files", (current) => mergeFiles(current, added.filter(isAcceptedFile)));
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="files">
        {(field) => (
          <div className="flex flex-col gap-3 pt-3">
            <Dropzone
              accept={ACCEPTED_FILE_EXTENSIONS}
              description={`PDF, Word, PNG or JPEG, up to 5 MB each and ${MAX_FILES} files`}
              maxFiles={MAX_FILES}
              onChange={addFiles}
            />
            {rejectedFile ? (
              <FieldError>
                {rejectedFile} must be a PDF, a Word file, a PNG or a JPEG under 5 MB.
              </FieldError>
            ) : null}
            <FieldError errors={field.state.meta.errors} />
            {field.state.value.length > 0 ? (
              <CardList>
                {field.state.value.map((file) => (
                  <CardListRow key={`${file.name}-${file.size}`}>
                    <StackedCell caption={formatFileSize(file.size)}>
                      <span className="font-medium text-sm">{file.name}</span>
                    </StackedCell>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      <ToolbarIconButton
                        aria-pressed={previewedFile === file}
                        label={`Preview ${file.name}`}
                        onClick={() =>
                          setPreviewedFile((current) => (current === file ? undefined : file))
                        }
                        type="button"
                        variant="ghost"
                      >
                        <EyeIcon />
                      </ToolbarIconButton>
                      <ToolbarIconButton
                        label={`Remove ${file.name}`}
                        onClick={() =>
                          field.handleChange((current) => current.filter((item) => item !== file))
                        }
                        type="button"
                        variant="ghost"
                      >
                        <XIcon />
                      </ToolbarIconButton>
                    </div>
                  </CardListRow>
                ))}
              </CardList>
            ) : null}
            {previewedFile && field.state.value.includes(previewedFile) ? (
              <LocalFilePreview file={previewedFile} />
            ) : null}
          </div>
        )}
      </form.Field>
      <ComposerProperties>
        <form.Field
          listeners={{
            onChange: ({ value }) => form.setFieldValue("rendition", renditionsOf(value)[0]),
          }}
          name="category"
        >
          {(field) => (
            <PillField label="Category">
              <SelectPill
                icon={<FileArchiveIcon />}
                labels={DOCUMENT_CATEGORY_LABELS}
                onChange={field.handleChange}
                options={documentCategorySchema.options}
                value={field.state.value}
              />
            </PillField>
          )}
        </form.Field>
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
        <form.Subscribe selector={(state) => state.values.category}>
          {(category) => (
            <form.Field name="rendition">
              {(field) => (
                <PillField label="Rendition">
                  <SelectPill
                    icon={<FileTextIcon />}
                    labels={DOCUMENT_RENDITION_LABELS}
                    onChange={field.handleChange}
                    options={renditionsOf(category)}
                    value={field.state.value}
                  />
                </PillField>
              )}
            </form.Field>
          )}
        </form.Subscribe>
        <form.Field name="certified">
          {(field) => <CertifiedPill onChange={field.handleChange} value={field.state.value} />}
        </form.Field>
      </ComposerProperties>
      <ComposerFooter>
        {uploadDocument.isError ? (
          <FieldError className="mr-auto">Could not upload every file. Try again.</FieldError>
        ) : null}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => <SubmitButton isSubmitting={isSubmitting}>Upload</SubmitButton>}
        </form.Subscribe>
      </ComposerFooter>
    </form>
  );
}
