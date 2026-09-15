import { Link, getRouteApi } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Languages,
  LockKeyhole,
} from "lucide-react";

import { Button } from "~/core/components/ui/button";
import { EmptyState } from "~/core/components/ui/data-state";
import { DocumentEditDialog } from "~/features/documents/components/document-edit-dialog";
import type { DocumentSummary } from "~/features/documents/document.contracts";

const routeApi = getRouteApi("/documents/$documentId");

export function DocumentDetailPage() {
  const document = routeApi.useLoaderData();
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-10 items-center justify-between border-b px-6">
        <Link
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          search={{
            category: [],
            certification: [],
            language: [],
            rendition: [],
            sort: "name-asc",
            tab: "all",
          }}
          to="/documents"
        >
          <ArrowLeft className="size-3.5" />
          Documents
        </Link>
        <DocumentEditDialog document={document} />
      </header>
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="flex items-start gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-muted/50">
            <FileText className="size-5" />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">{document.category}</p>
            <h1 className="text-2xl font-semibold">{document.name}</h1>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-md bg-muted/40 px-2 py-1.5">
            <Languages className="size-3.5" />
            {document.language}
          </span>
          <span className="rounded-md bg-muted/40 px-2 py-1.5">{document.rendition}</span>
          <span className="rounded-md bg-muted/40 px-2 py-1.5">{document.version}</span>
          {document.certified && (
            <span className="inline-flex items-center gap-1 rounded-md bg-green-500/10 px-2 py-1.5 text-green-500">
              <CheckCircle2 className="size-3.5" />
              Certified
            </span>
          )}
        </div>
        <DocumentFilePreview document={document} />
      </main>
    </div>
  );
}

function DocumentFilePreview({ document }: { document: DocumentSummary }) {
  const fileUrl = `/api/documents/${document.id}?category=${encodeURIComponent(document.category)}`;

  return (
    <section className="mt-10 overflow-hidden rounded-lg bg-muted/20">
      <div className="flex h-10 items-center gap-2 px-3">
        <FileText className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">{document.fileName}</span>
        <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
          <LockKeyhole className="size-3" />
          Private
        </span>
        <Button
          className="h-7 gap-1.5 px-2 text-xs"
          render={
            <a
              aria-label={`Open ${document.fileName}`}
              href={fileUrl}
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
        <Button
          className="h-7 gap-1.5 px-2 text-xs"
          render={
            <a aria-label={`Download ${document.fileName}`} href={`${fileUrl}&download=1`}>
              <Download className="size-3.5" />
              Download
            </a>
          }
          size="xs"
          variant="ghost"
        />
      </div>
      <PersistedDocumentPreview
        contentType={document.contentType}
        fileName={document.fileName}
        url={fileUrl}
      />
    </section>
  );
}

function PersistedDocumentPreview({
  contentType,
  fileName,
  url,
}: {
  contentType: string;
  fileName: string;
  url: string;
}) {
  if (contentType === "application/pdf")
    return (
      <iframe
        className="h-[620px] w-full bg-white"
        src={`${url}#toolbar=0&navpanes=0`}
        title={`Preview of ${fileName}`}
      />
    );
  if (contentType.startsWith("image/"))
    return (
      <div className="flex min-h-[420px] items-center justify-center bg-background/50 p-6">
        <img
          alt={`Preview of ${fileName}`}
          className="max-h-[720px] max-w-full object-contain"
          src={url}
        />
      </div>
    );
  return (
    <EmptyState
      className="rounded-none bg-background/30"
      description="This file type cannot be rendered in the browser. Use Download to open it locally."
      icon={<FileText className="size-5" />}
      title="No browser preview"
    />
  );
}
