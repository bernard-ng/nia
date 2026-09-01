import { createServerFn } from "@tanstack/react-start";

import { createAppApi } from "~/core/api/api.server";

import { documentIdSchema, updateDocumentSchema, uploadDocumentSchema } from "./document.contracts";

export const getDocuments = createServerFn({ method: "GET" }).handler(async () => {
  const api = await createAppApi();
  return api.documents.list();
});

export const getDocumentFile = createServerFn({ method: "GET" })
  .validator(documentIdSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.documents.getFile(data);
  });

export const uploadDocument = createServerFn({ method: "POST" })
  .validator(uploadDocumentSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.documents.upload(data);
  });

export const updateDocument = createServerFn({ method: "POST" })
  .validator(updateDocumentSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.documents.update(data);
  });

export const deleteDocument = createServerFn({ method: "POST" })
  .validator(documentIdSchema)
  .handler(async ({ data }) => {
    const api = await createAppApi();
    return api.documents.delete(data);
  });
