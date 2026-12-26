import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "~/core/ui/components/button";
import { TablePage } from "~/core/ui/components/list-page";
import { ToolbarIconButton } from "~/core/ui/components/page-toolbar";
import { PageActions } from "~/core/ui/components/page-toolbar-slots";

import { DocumentsList } from "../components/documents-list";
import { UploadDocumentDialog } from "../components/upload-document-dialog";
import { documentsQuery } from "../document.queries";
import { fromColumnFilters, toColumnFilters } from "../model/document-filters";

const routeApi = getRouteApi("/documents/");

export function DocumentsPage() {
  const { data: documents } = useQuery({
    ...documentsQuery(),
    initialData: routeApi.useLoaderData(),
  });
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  return (
    <TablePage title="Documents">
      <PageActions>
        <ToolbarIconButton
          label="Upload documents"
          onClick={() => setIsUploadOpen(true)}
          type="button"
        >
          <PlusIcon />
        </ToolbarIconButton>
      </PageActions>
      <DocumentsList
        documents={documents}
        emptyAction={
          <Button onClick={() => setIsUploadOpen(true)} size="sm" variant="secondary">
            Upload documents
          </Button>
        }
        filters={toColumnFilters(search)}
        onFiltersChange={(filters) =>
          navigate({
            replace: true,
            search: (previous) => ({ ...previous, ...fromColumnFilters(filters) }),
          })
        }
        onSearchChange={(q) =>
          navigate({ replace: true, search: (previous) => ({ ...previous, q }) })
        }
        search={search.q}
      />

      <UploadDocumentDialog onOpenChange={setIsUploadOpen} open={isUploadOpen} />
    </TablePage>
  );
}
