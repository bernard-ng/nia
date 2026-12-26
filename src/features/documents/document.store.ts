import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { DocumentGrouping } from "./model/document-groups";

type DocumentDisplay = { grouping: DocumentGrouping; showEmptyGroups: boolean };

type DocumentDisplayStore = DocumentDisplay & {
  change: (settings: Partial<DocumentDisplay>) => void;
  reset: () => void;
};

export const defaultDocumentDisplay: DocumentDisplay = {
  grouping: "category",
  showEmptyGroups: false,
};

/** How this browser groups the documents. The table keeps the order and the properties. */
export const useDocumentDisplay = create<DocumentDisplayStore>()(
  persist(
    (set) => ({
      ...defaultDocumentDisplay,
      change: (settings) => set(settings),
      reset: () => set(defaultDocumentDisplay),
    }),
    {
      name: "nia-document-display",
      partialize: ({ grouping, showEmptyGroups }) => ({ grouping, showEmptyGroups }),
    },
  ),
);
