import { FileTextIcon, UploadIcon, XIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useCallback, useId, useRef, useState } from "react";

import { formatFileSize } from "../lib/format";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { ToolbarIconButton } from "./page-toolbar";

type DropzoneProps = Omit<ComponentProps<"section">, "onChange"> & {
  accept?: string;
  description?: ReactNode;
  disabled?: boolean;
  /** Why the chosen file cannot be used, in place of its size. */
  error?: string | null;
  file?: File | null;
  inputId?: string;
  /** What the file is for, when a form takes several. */
  label?: string;
  maxFiles?: number;
  onChange: (files: File[]) => void;
  onRemove?: () => void;
  /** "row" keeps one height with and without a file, for a form that takes several. */
  variant?: "default" | "row";
};

/** Takes a file dropped on it or chosen by a click anywhere in it, then shows its name and its size. */
function Dropzone({
  accept,
  className,
  description = "PDF or DOCX",
  disabled = false,
  error,
  file,
  inputId,
  label,
  maxFiles = 1,
  onChange,
  onRemove,
  variant = "default",
  ...props
}: DropzoneProps) {
  const generatedInputId = useId();
  const id = inputId ?? generatedInputId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      if (disabled || fileList === null) {
        return;
      }

      onChange(Array.from(fileList).slice(0, maxFiles));

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
    [disabled, maxFiles, onChange],
  );

  const isRow = variant === "row";

  return (
    <section
      aria-label={label ?? "File drop zone"}
      className={cn(
        "relative rounded-xl border bg-card transition-colors duration-150 has-[input:focus-visible]:border-primary has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-primary/20",
        !file && "border-muted-foreground/50 border-dashed hover:bg-muted/50",
        file && error && "border-danger",
        dragActive && "border-primary border-dashed bg-primary/5 hover:bg-primary/5",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
      onDragEnter={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();

        // Moving over a child leaves the parent too: only a pointer that is out of the zone ends the drag.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragActive(false);
        }
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        setDragActive(false);
        handleFiles(event.dataTransfer.files);
      }}
      role="group"
      {...props}
    >
      <input
        accept={accept}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={error ? true : undefined}
        aria-label={label ?? "File to upload"}
        className="sr-only"
        disabled={disabled}
        id={id}
        multiple={maxFiles > 1}
        onChange={(event) => handleFiles(event.target.files)}
        ref={inputRef}
        type="file"
      />
      {file ? (
        <div
          className={cn(
            "flex min-w-0 items-center gap-3 py-2.5 pr-2.5 pl-3.5",
            isRow && "min-h-16",
          )}
        >
          <FileTextIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm" title={file.name}>
              {file.name}
            </p>
            {error ? (
              <p className="text-danger-strong text-xs leading-5" id={`${id}-error`} role="alert">
                {error}
              </p>
            ) : (
              <p className="type-caption tabular-nums">
                {label ? `${label} · ` : ""}
                {formatFileSize(file.size)}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              onClick={() => inputRef.current?.click()}
              size="sm"
              type="button"
              variant="ghost"
            >
              Replace
            </Button>
            {onRemove ? (
              <ToolbarIconButton
                label="Remove the file"
                onClick={() => {
                  onRemove();
                  inputRef.current?.focus();
                }}
                variant="ghost"
              >
                <XIcon />
              </ToolbarIconButton>
            ) : null}
          </div>
        </div>
      ) : (
        <label
          className={cn(
            "flex cursor-pointer text-sm",
            isRow
              ? "min-h-16 items-center gap-3 py-2.5 pr-3.5 pl-3.5"
              : "flex-col items-center justify-center gap-0.5 px-6 py-10 text-center",
          )}
          htmlFor={id}
        >
          <UploadIcon
            aria-hidden="true"
            className={cn("shrink-0 text-muted-foreground", isRow ? "size-4" : "mb-2 size-5")}
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium">
              {isRow && label ? `${label}: drop` : "Drop"} a file or{" "}
              <span className="underline decoration-border-strong underline-offset-3">
                choose one
              </span>
            </span>
            <span className="type-caption">{description}</span>
          </span>
        </label>
      )}
    </section>
  );
}

export { Dropzone };
