import { Link } from "@tanstack/react-router";
import { FileTextIcon } from "lucide-react";

import { formatShortDay } from "~/core/lib/dates";
import { Badge } from "~/core/ui/components/badge";
import { CardFrame } from "~/core/ui/components/card-frame";
import { RecordLink } from "~/core/ui/components/record-list";
import { StatusDot } from "~/core/ui/components/status-dot";

import type { DocumentSummary } from "../document.contracts";
import { documentUrl, fileFormat } from "../model/document-files";
import type { DocumentCardProperty } from "./document-columns";

type DocumentCardProps = {
  document: DocumentSummary;
  isPropertyVisible: (property: DocumentCardProperty) => boolean;
};

export function DocumentCard({ document, isPropertyVisible }: DocumentCardProps) {
  const details = [
    isPropertyVisible("language") && document.language,
    isPropertyVisible("rendition") && document.rendition,
    isPropertyVisible("version") && document.version,
    isPropertyVisible("updatedAt") && formatShortDay(document.updatedAt),
  ].filter(Boolean);

  return (
    <CardFrame
      className="relative flex min-w-0 flex-col overflow-hidden transition-colors duration-150 focus-within:bg-(--row-hover) hover:bg-(--row-hover)"
      render={<li />}
    >
      <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden border-b bg-muted">
        <DocumentThumbnail document={document} />
        <Badge className="absolute top-2 left-2" variant="secondary">
          {fileFormat(document)}
        </Badge>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-3 py-2.5">
        <RecordLink
          className="truncate font-medium text-sm"
          render={<Link params={{ documentId: document.id }} to="/documents/$documentId" />}
        >
          {document.name}
        </RecordLink>
        {isPropertyVisible("fileName") ? (
          <p className="type-caption truncate" title={document.fileName}>
            {document.fileName}
          </p>
        ) : null}
        {details.length > 0 ? (
          <p className="type-caption truncate tabular-nums">{details.join(" · ")}</p>
        ) : null}
        {isPropertyVisible("certification") && document.certified ? (
          <StatusDot className="mt-1" tone="success">
            Certified
          </StatusDot>
        ) : null}
      </div>
    </CardFrame>
  );
}

function DocumentThumbnail({ document }: Pick<DocumentCardProps, "document">) {
  const url = documentUrl(document);

  if (document.contentType === "application/pdf") {
    return (
      <iframe
        className="pointer-events-none size-full bg-white"
        loading="lazy"
        src={`${url}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
        tabIndex={-1}
        title={`First page of ${document.name}`}
      />
    );
  }

  if (document.contentType.startsWith("image/")) {
    return <img alt="" className="size-full object-cover" loading="lazy" src={url} />;
  }

  return <FileTextIcon aria-hidden="true" className="size-8 text-muted-foreground" />;
}
