import { createServerFn } from "@tanstack/react-start";

import {
  documentIdSchema,
  updateDocumentSchema,
  uploadDocumentSchema,
} from "~/features/workspace/domain/contracts";

import { createAppWorkspaceApi } from "../application/workspace-api.server";

export const getDocuments = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppWorkspaceApi();
  return api.documents.list();
});

export const getDocumentFile = createServerFn({ method: "GET" })
  .validator(documentIdSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.documents.getFile(data);
  });

export const uploadDocument = createServerFn({ method: "POST" })
  .validator(uploadDocumentSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.documents.upload(data);
  });

export const updateDocument = createServerFn({ method: "POST" })
  .validator(updateDocumentSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.documents.update(data);
  });

export const deleteDocument = createServerFn({ method: "POST" })
  .validator(documentIdSchema)
  .handler(async ({ data }) => {
    const api = await createAppWorkspaceApi();
    return api.documents.delete(data);
  });
