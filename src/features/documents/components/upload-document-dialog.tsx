import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  BadgeCheck,
  CloudUpload,
  ExternalLink,
  Eye,
  FileArchive,
  FileText,
  FileType2,
  Languages,
  Plus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "~/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/core/components/ui/dialog";
import { PropertySelector } from "~/core/components/ui/property-selector";
import { queryKeys } from "~/core/integrations/tanstack-query-provider";
import { cn } from "~/core/lib/utils";
import type {
  DocumentCategory,
  DocumentLanguage,
  DocumentRendition,
  DocumentSummary,
} from "~/features/documents/document.contracts";
import { uploadDocument } from "~/features/documents/document.functions";

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const INITIAL_VALUES = {
  category: "Evidence" as DocumentCategory,
  certified: false,
  files: [] as File[],
  language: "EN" as DocumentLanguage,
  rendition: "Original" as DocumentRendition,
};

export function UploadDocumentDialog({ iconOnly = false }: { iconOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useServerFn(uploadDocument);
  const queryClient = useQueryClient();
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: upload,
    onSuccess: (created) => {
      queryClient.setQueryData<DocumentSummary[]>(queryKeys.documents, (current = []) => [
        created,
        ...current.filter((item) => item.id !== created.id),
      ]);
    },
  });
  const form = useForm({
    defaultValues: INITIAL_VALUES,
    onSubmit: async ({ value }) => {
      if (!value.files.length) {
        setError("Choose at least one document.");
        return;
      }
      setError("");
      try {
        for (const file of value.files) {
          await mutation.mutateAsync({
            data: {
              base64: await fileToBase64(file),
              byteSize: file.size,
              category: value.category,
              certified: value.certified,
              contentType: file.type as "application/pdf",
              fileName: file.name,
              language: value.language,
              name: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
              rendition: value.rendition,
            },
          });
        }
        await queryClient.invalidateQueries({ queryKey: queryKeys.documents });
        await router.invalidate();
        form.reset();
        setPreviewFile(null);
        setOpen(false);
      } catch {
        setError("The upload could not be completed. Check the file and try again.");
      }
    },
  });

  useEffect(() => {
    if (!(previewFile && isBrowserPreviewable(previewFile))) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(previewFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [previewFile]);

  function addFiles(incoming: FileList | File[]) {
    const files = Array.from(incoming);
    const invalid = files.find(
      (file) => !ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE,
    );
    if (invalid) {
      setError(`${invalid.name} must be a PDF, Word document, PNG, or JPEG under 5 MB.`);
      return;
    }
    setError("");
    const current = form.getFieldValue("files");
    const next = [
      ...current,
      ...files.filter(
        (file) => !current.some((item) => item.name === file.name && item.size === file.size),
      ),
    ].slice(0, 5);
    form.setFieldValue("files", next);
    if (!previewFile) setPreviewFile(next.find(isBrowserPreviewable) ?? null);
  }

  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          form.reset();
          setError("");
          setPreviewFile(null);
        }
      }}
      open={open}
    >
      <DialogTrigger
        render={
          <Button
            aria-label={iconOnly ? "Upload documents" : undefined}
            size={iconOnly ? "icon" : "default"}
            variant={iconOnly ? "ghost" : "default"}
          />
        }
      >
        <Plus />
        {!iconOnly && "Upload documents"}
      </DialogTrigger>
      <DialogContent
        className={cn(
          "max-h-[90vh] w-full gap-0 overflow-y-auto p-0 shadow-xl",
          previewFile ? "top-1/2 sm:max-w-[900px]" : "top-[30%] sm:max-w-[750px]",
        )}
      >
        <DialogHeader>
          <DialogTitle className="sr-only">Upload documents</DialogTitle>
          <DialogDescription className="sr-only">
            Add reusable evidence and application artifacts to Nia.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <div className="space-y-4 px-4 pb-5 pt-8">
            <div>
              <h2 className="text-2xl font-medium tracking-tight">Upload documents</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Add reusable evidence and application artifacts to your account.
              </p>
            </div>
            <form.Field name="files">
              {(field) => (
                <div className="space-y-3">
                  <button
                    className={cn(
                      "flex min-h-36 w-full flex-col items-center justify-center rounded-lg border border-dashed px-6 text-center transition-colors",
                      dragging
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-muted-foreground/60 hover:bg-accent/20",
                    )}
                    onClick={() => inputRef.current?.click()}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={(event) => {
                      event.preventDefault();
                      setDragging(false);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragging(false);
                      addFiles(event.dataTransfer.files);
                    }}
                    type="button"
                  >
                    <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted/60">
                      <CloudUpload className="size-5 text-muted-foreground" />
                    </span>
                    <span className="text-sm font-medium">Drop files here or click to browse</span>
                    <span className="mt-1 text-xs text-muted-foreground">
                      PDF, Word, PNG, or JPEG · up to 5 MB each
                    </span>
                  </button>
                  <input
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    className="sr-only"
                    multiple
                    onChange={(event) => {
                      if (event.target.files) addFiles(event.target.files);
                      event.target.value = "";
                    }}
                    ref={inputRef}
                    type="file"
                  />
                  {field.state.value.length > 0 && (
                    <div className="space-y-1.5">
                      {field.state.value.map((file, index) => (
                        <div
                          className="flex items-center gap-3 rounded-md bg-muted/30 px-3 py-2"
                          key={`${file.name}-${file.size}`}
                        >
                          <span className="flex size-8 items-center justify-center rounded bg-muted">
                            <FileText className="size-4 text-muted-foreground" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{file.name}</span>
                            <span className="block text-[11px] text-muted-foreground">
                              {formatBytes(file.size)}
                            </span>
                          </span>
                          <Button
                            aria-label={`Preview ${file.name}`}
                            className="h-7 gap-1.5 px-2 text-xs"
                            onClick={() => setPreviewFile(file)}
                            size="xs"
                            type="button"
                            variant={previewFile === file ? "secondary" : "ghost"}
                          >
                            <Eye className="size-3.5" />
                            Preview
                          </Button>
                          <Button
                            aria-label={`Remove ${file.name}`}
                            className="size-7"
                            onClick={() => {
                              const next = field.state.value.filter(
                                (_, itemIndex) => itemIndex !== index,
                              );
                              field.handleChange(next);
                              if (previewFile === file)
                                setPreviewFile(next.find(isBrowserPreviewable) ?? null);
                            }}
                            size="icon"
                            type="button"
                            variant="ghost"
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  {previewFile && (
                    <div className="overflow-hidden rounded-lg bg-muted/30">
                      <div className="flex h-10 items-center gap-2 px-3">
                        <FileText className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {previewFile.name}
                        </span>
                        {previewUrl && (
                          <Button
                            className="h-7 gap-1.5 px-2 text-xs"
                            render={
                              <a
                                aria-label={`Open ${previewFile.name}`}
                                href={previewUrl}
                                rel="noreferrer"
                                target="_blank"
                              >
                                <ExternalLink className="size-3.5" />
                                Open
                              </a>
                            }
                            size="xs"
                            variant="ghost"
                          />
                        )}
                        <Button
                          aria-label="Close preview"
                          className="size-7"
                          onClick={() => setPreviewFile(null)}
                          size="icon"
                          type="button"
                          variant="ghost"
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                      <DocumentPreview file={previewFile} url={previewUrl} />
                    </div>
                  )}
                </div>
              )}
            </form.Field>

            <div className="flex flex-wrap gap-1.5">
              <form.Field name="category">
                {(field) => (
                  <PropertySelector
                    className="h-7 w-auto min-w-32 px-2.5 text-xs"
                    onChange={field.handleChange}
                    options={[
                      { icon: <FileArchive />, label: "Evidence", value: "Evidence" },
                      { icon: <FileText />, label: "Artifact", value: "Artifact" },
                    ]}
                    searchPlaceholder="Set category…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="language">
                {(field) => (
                  <PropertySelector
                    className="h-7 w-auto min-w-32 px-2.5 text-xs"
                    onChange={field.handleChange}
                    options={[
                      { icon: <Languages />, label: "English", value: "EN" },
                      { icon: <Languages />, label: "French", value: "FR" },
                    ]}
                    searchPlaceholder="Set language…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="rendition">
                {(field) => (
                  <PropertySelector
                    className="h-7 w-auto min-w-40 px-2.5 text-xs"
                    onChange={field.handleChange}
                    options={[
                      { icon: <FileType2 />, label: "Original", value: "Original" },
                      {
                        icon: <BadgeCheck />,
                        label: "Certified translation",
                        value: "Certified translation",
                      },
                      { icon: <FileText />, label: "Resume", value: "Resume" },
                      {
                        icon: <FileText />,
                        label: "Motivation letter",
                        value: "Motivation letter",
                      },
                    ]}
                    searchPlaceholder="Set rendition…"
                    value={field.state.value}
                  />
                )}
              </form.Field>
              <form.Field name="certified">
                {(field) => (
                  <Button
                    aria-pressed={field.state.value}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => field.handleChange(!field.state.value)}
                    size="xs"
                    type="button"
                    variant="secondary"
                  >
                    <BadgeCheck
                      className={field.state.value ? "text-emerald-500" : "text-muted-foreground"}
                    />
                    {field.state.value ? "Certified" : "Not certified"}
                  </Button>
                )}
              </form.Field>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex items-center justify-end gap-2 border-t px-4 py-2.5">
            <Button onClick={() => setOpen(false)} size="sm" type="button" variant="ghost">
              Cancel
            </Button>
            <form.Subscribe
              selector={(state) =>
                [state.canSubmit, state.isSubmitting, state.values.files.length] as const
              }
            >
              {([canSubmit, isSubmitting, count]) => (
                <Button
                  disabled={!canSubmit || isSubmitting || count === 0}
                  size="sm"
                  type="submit"
                >
                  {isSubmitting
                    ? "Uploading…"
                    : count > 1
                      ? `Upload ${count} documents`
                      : "Upload document"}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

async function fileToBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 32_768)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32_768));
  return btoa(binary);
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function isBrowserPreviewable(file: File) {
  return file.type === "application/pdf" || file.type.startsWith("image/");
}

function DocumentPreview({ file, url }: { file: File; url: string | null }) {
  if (file.type === "application/pdf" && url)
    return (
      <iframe
        className="h-[380px] w-full bg-white"
        src={`${url}#toolbar=0&navpanes=0`}
        title={`Preview of ${file.name}`}
      />
    );

  if (file.type.startsWith("image/") && url)
    return (
      <div className="flex h-[380px] items-center justify-center bg-background/50 p-4">
        <img
          alt={`Preview of ${file.name}`}
          className="max-h-full max-w-full object-contain"
          src={url}
        />
      </div>
    );

  return (
    <div className="flex h-52 flex-col items-center justify-center bg-background/50 px-6 text-center">
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted">
        <FileText className="size-5 text-muted-foreground" />
      </span>
      <p className="text-sm font-medium">Preview is not available for this file</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
        Word documents cannot be rendered reliably in the browser. You can still upload this file to
        Nia.
      </p>
    </div>
  );
}
