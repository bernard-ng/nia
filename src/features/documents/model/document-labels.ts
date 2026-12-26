import type { DocumentCategory, DocumentLanguage, DocumentRendition } from "../document.contracts";

export const DOCUMENT_CATEGORY_LABELS = {
  Artifact: "Artifact",
  Evidence: "Evidence",
} satisfies Record<DocumentCategory, string>;

export const DOCUMENT_LANGUAGE_LABELS = {
  EN: "English",
  FR: "French",
} satisfies Record<DocumentLanguage, string>;

export const DOCUMENT_RENDITION_LABELS = {
  "Certified translation": "Certified translation",
  "Motivation letter": "Motivation letter",
  Original: "Original",
  Resume: "Resume",
} satisfies Record<DocumentRendition, string>;

const renditionsByCategory = {
  Artifact: ["Resume", "Motivation letter"],
  Evidence: ["Original", "Certified translation"],
} satisfies Record<DocumentCategory, DocumentRendition[]>;

export function renditionsOf(category: DocumentCategory): readonly DocumentRendition[] {
  return renditionsByCategory[category];
}
