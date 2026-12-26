import { useEffect, useState } from "react";

import { CardFrame } from "~/core/ui/components/card-frame";

import { FilePreview } from "./file-preview";

type LocalFilePreviewProps = { file: File };

/** Shows a file that is still on the computer of the reader. */
export function LocalFilePreview({ file }: LocalFilePreviewProps) {
  const [url, setUrl] = useState<string>();

  // The browser keeps the address of a file in memory until it is told to forget it.
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) {
    return null;
  }

  return (
    <CardFrame className="overflow-hidden">
      <FilePreview className="h-90" contentType={file.type} fileName={file.name} url={url} />
    </CardFrame>
  );
}
