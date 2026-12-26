import {
  type DocumentSummary,
  documentCategorySchema,
  documentLanguageSchema,
  documentRenditionSchema,
} from "../document.contracts";
import {
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_LANGUAGE_LABELS,
  DOCUMENT_RENDITION_LABELS,
} from "./document-labels";

export type DocumentGrouping = "category" | "language" | "none" | "rendition";

type DocumentGroup = { documents: DocumentSummary[]; id: string; label: string };

const groupDefinitions = {
  category: documentCategorySchema.options.map((id) => ({
    id,
    label: DOCUMENT_CATEGORY_LABELS[id],
  })),
  language: documentLanguageSchema.options.map((id) => ({
    id,
    label: DOCUMENT_LANGUAGE_LABELS[id],
  })),
  rendition: documentRenditionSchema.options.map((id) => ({
    id,
    label: DOCUMENT_RENDITION_LABELS[id],
  })),
};

export function groupDocuments(
  documents: DocumentSummary[],
  grouping: DocumentGrouping,
  showEmptyGroups: boolean,
): DocumentGroup[] {
  if (grouping === "none") {
    return [{ documents, id: "all", label: "Documents" }];
  }

  return groupDefinitions[grouping]
    .map((group) => ({
      ...group,
      documents: documents.filter((document) => document[grouping] === group.id),
    }))
    .filter((group) => showEmptyGroups || group.documents.length > 0);
}
