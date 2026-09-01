import type { z } from "zod";

import { type Actor, READ_PERMISSION, WRITE_PERMISSION, runAction } from "~/core/api/actor.server";

import { documentIdSchema, updateDocumentSchema, uploadDocumentSchema } from "./document.contracts";
import {
  appendDocument,
  deleteDocumentRecord,
  readDocumentFile,
  readDocuments,
  updateDocumentRecord,
} from "./document.repository.server";

export function createDocumentService(actor: Actor) {
  return {
    delete: (input: z.input<typeof documentIdSchema>) =>
      runAction(actor, WRITE_PERMISSION, () => deleteDocumentRecord(documentIdSchema.parse(input))),
    getFile: (input: z.input<typeof documentIdSchema>) =>
      runAction(actor, READ_PERMISSION, () => readDocumentFile(documentIdSchema.parse(input))),
    list: () => runAction(actor, READ_PERMISSION, () => readDocuments()),
    update: (input: z.input<typeof updateDocumentSchema>) =>
      runAction(actor, WRITE_PERMISSION, () =>
        updateDocumentRecord(updateDocumentSchema.parse(input)),
      ),
    upload: (input: z.input<typeof uploadDocumentSchema>) =>
      runAction(actor, WRITE_PERMISSION, () => appendDocument(uploadDocumentSchema.parse(input))),
  };
}
