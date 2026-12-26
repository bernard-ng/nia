import { FileTextIcon } from "lucide-react";

import { EmptyState } from "~/core/ui/components/empty-state";
import { cn } from "~/core/ui/lib/utils";

type FilePreviewProps = { className?: string; contentType: string; fileName: string; url: string };

/** The file itself when the browser can show it. A Word file can only be downloaded. */
export function FilePreview({ className, contentType, fileName, url }: FilePreviewProps) {
  if (contentType === "application/pdf") {
    return (
      <iframe
        className={cn("h-155 w-full bg-white", className)}
        src={`${url}#toolbar=0&navpanes=0`}
        title={`Preview of ${fileName}`}
      />
    );
  }

  if (contentType.startsWith("image/")) {
    return (
      <div className={cn("flex h-155 items-center justify-center p-4", className)}>
        <img
          alt={`Preview of ${fileName}`}
          className="max-h-full max-w-full object-contain"
          src={url}
        />
      </div>
    );
  }

  return (
    <EmptyState
      description="The browser cannot show this type of file."
      icon={<FileTextIcon />}
      title="No preview"
    />
  );
}
