import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DocumentGrouping = "category" | "language" | "rendition" | "none";
export type DocumentDisplayProperty =
  | "fileName"
  | "language"
  | "rendition"
  | "certification"
  | "version"
  | "updated";

export const DEFAULT_DOCUMENT_DISPLAY_PROPERTIES: Record<DocumentDisplayProperty, boolean> = {
  certification: true,
  fileName: true,
  language: true,
  rendition: true,
  updated: true,
  version: true,
};

type DocumentStore = {
  grouping: DocumentGrouping;
  showEmptyGroups: boolean;
  displayProperties: Record<DocumentDisplayProperty, boolean>;
  setGrouping: (grouping: DocumentGrouping) => void;
  setShowEmptyGroups: (show: boolean) => void;
  toggleDisplayProperty: (property: DocumentDisplayProperty) => void;
};

export const useDocumentStore = create<DocumentStore>()(
  persist(
    (set) => ({
      displayProperties: { ...DEFAULT_DOCUMENT_DISPLAY_PROPERTIES },
      grouping: "category",
      setGrouping: (grouping) => set({ grouping }),
      setShowEmptyGroups: (showEmptyGroups) => set({ showEmptyGroups }),
      showEmptyGroups: false,
      toggleDisplayProperty: (property) =>
        set((state) => ({
          displayProperties: {
            ...state.displayProperties,
            [property]: !state.displayProperties[property],
          },
        })),
    }),
    {
      merge: (persisted, current) => {
        const saved = persisted as Partial<DocumentStore>;
        return {
          ...current,
          ...saved,
          displayProperties: { ...DEFAULT_DOCUMENT_DISPLAY_PROPERTIES, ...saved.displayProperties },
        };
      },
      name: "nia-documents-display",
    },
  ),
);
