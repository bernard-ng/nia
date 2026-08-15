import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Languages,
  LockKeyhole,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "~/components/ui/button";
import { EmptyState, PageSkeleton, RouteErrorState } from "~/components/ui/data-state";
import { Skeleton } from "~/components/ui/skeleton";
import { workspaceQueryKeys } from "~/core/integrations/tanstack-query/provider";
import { DocumentEditDialog } from "~/features/documents/components/document-edit-dialog";
import type { DocumentSummary } from "~/features/workspace/domain/types";
import { getDocumentFile, getDocuments } from "~/features/workspace/server/workspace.functions";

export const Route = createFileRoute("/documents/$documentId")({
  ssr: "data-only",
  loader: async ({ params }) => {
    const item = (await getDocuments()).find((document) => document.id === params.documentId);
    if (!item) throw notFound();
    return item;
  },
  pendingComponent: () => <PageSkeleton rows={3} />,
  errorComponent: ({ error, reset }) => <RouteErrorState error={error} reset={reset} />,
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.name ?? "Document"} · Nia` }] }),
  component: DocumentDetailPage,
});

function DocumentDetailPage() {
  const document = Route.useLoaderData();
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-10 items-center justify-between border-b px-6">
        <Link
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          search={{
            tab: "all",
            category: [],
            language: [],
            rendition: [],
            certification: [],
            sort: "name-asc",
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
  const loadFile = useServerFn(getDocumentFile);
  const fileQuery = useQuery({
    queryFn: () => loadFile({ data: { category: document.category, id: document.id } }),
    queryKey: workspaceQueryKeys.documentFile(document.id),
  });
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!fileQuery.data) {
      setObjectUrl(null);
      return;
    }
    const binary = atob(fileQuery.data.base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const url = URL.createObjectURL(new Blob([bytes], { type: fileQuery.data.contentType }));
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [fileQuery.data]);

  if (fileQuery.isPending)
    return (
      <section className="mt-10 overflow-hidden rounded-lg bg-muted/20">
        <div className="flex h-10 items-center gap-2 px-3">
          <Skeleton className="size-4" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="h-[620px] w-full rounded-none" />
      </section>
    );

  if (fileQuery.isError)
    return (
      <EmptyState
        action={
          <Button onClick={() => fileQuery.refetch()} size="sm" variant="outline">
            Try again
          </Button>
        }
        className="mt-10 bg-muted/20"
        description="The uploaded file could not be loaded."
        icon={<FileText className="size-5" />}
        title="Preview unavailable"
      />
    );

  return (
    <section className="mt-10 overflow-hidden rounded-lg bg-muted/20">
      <div className="flex h-10 items-center gap-2 px-3">
        <FileText className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium">
          {fileQuery.data.fileName}
        </span>
        <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
          <LockKeyhole className="size-3" />
          Private
        </span>
        {objectUrl && (
          <>
            <Button asChild className="h-7 gap-1.5 px-2 text-xs" size="xs" variant="ghost">
              <a href={objectUrl} rel="noreferrer" target="_blank">
                <ExternalLink className="size-3.5" />
                Open
              </a>
            </Button>
            <Button asChild className="h-7 gap-1.5 px-2 text-xs" size="xs" variant="ghost">
              <a download={fileQuery.data.fileName} href={objectUrl}>
                <Download className="size-3.5" />
                Download
              </a>
            </Button>
          </>
        )}
      </div>
      <PersistedDocumentPreview
        contentType={fileQuery.data.contentType}
        fileName={fileQuery.data.fileName}
        url={objectUrl}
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
  url: string | null;
}) {
  if (!url) return <Skeleton className="h-[620px] w-full rounded-none" />;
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
