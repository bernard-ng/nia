import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { queryKeys } from "~/core/query/query-keys";

import { deleteDocument, getDocuments, updateDocument, uploadDocument } from "./document.functions";

export function documentsQuery() {
  return queryOptions({ queryFn: () => getDocuments(), queryKey: queryKeys.documents });
}

/** The form shows the error next to the files. */
export function uploadDocumentMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.documents] },
    mutationFn: (data: Parameters<typeof uploadDocument>[0]["data"]) => uploadDocument({ data }),
  });
}

export function updateDocumentMutation() {
  return mutationOptions({
    meta: { invalidates: [queryKeys.documents] },
    mutationFn: (data: Parameters<typeof updateDocument>[0]["data"]) => updateDocument({ data }),
  });
}

export function deleteDocumentMutation() {
  return mutationOptions({
    meta: {
      errorMessage: "Could not delete the document. Try again.",
      successMessage: "Document deleted",
    },
    mutationFn: (data: Parameters<typeof deleteDocument>[0]["data"]) => deleteDocument({ data }),
  });
}
