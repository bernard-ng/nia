import type { z } from "zod";

import {
  documentIdSchema,
  updateDocumentSchema,
  uploadDocumentSchema,
} from "~/features/workspace/domain/contracts";

import {
  appendDocument,
  deleteDocumentRecord,
  readDocumentFile,
  readDocuments,
  updateDocumentRecord,
} from "../../repositories/document.repository.server";
import {
  WORKSPACE_READ_PERMISSION,
  WORKSPACE_WRITE_PERMISSION,
  type WorkspaceActor,
  runWorkspaceAction,
} from "../workspace-actor.server";

export function createDocumentService(actor: WorkspaceActor) {
  return {
    delete: (input: z.input<typeof documentIdSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        deleteDocumentRecord(documentIdSchema.parse(input)),
      ),
    getFile: (input: z.input<typeof documentIdSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () =>
        readDocumentFile(documentIdSchema.parse(input)),
      ),
    list: () => runWorkspaceAction(actor, WORKSPACE_READ_PERMISSION, () => readDocuments()),
    update: (input: z.input<typeof updateDocumentSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        updateDocumentRecord(updateDocumentSchema.parse(input)),
      ),
    upload: (input: z.input<typeof uploadDocumentSchema>) =>
      runWorkspaceAction(actor, WORKSPACE_WRITE_PERMISSION, () =>
        appendDocument(uploadDocumentSchema.parse(input)),
      ),
  };
}
