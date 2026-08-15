import { create } from "zustand";
import { persist } from "zustand/middleware";

export type OpportunityGrouping = "none" | "status";
export type OpportunityOrdering = "manual" | "name" | "deadline";
export type OpportunityDisplayProperty =
  | "description"
  | "status"
  | "type"
  | "organization"
  | "language"
  | "deadline";

export const DEFAULT_OPPORTUNITY_DISPLAY_PROPERTIES: Record<OpportunityDisplayProperty, boolean> = {
  deadline: true,
  description: true,
  language: true,
  organization: true,
  status: true,
  type: true,
};

type OpportunityStore = {
  grouping: OpportunityGrouping;
  ordering: OpportunityOrdering;
  displayProperties: Record<OpportunityDisplayProperty, boolean>;
  setGrouping: (grouping: OpportunityGrouping) => void;
  setOrdering: (ordering: OpportunityOrdering) => void;
  toggleDisplayProperty: (property: OpportunityDisplayProperty) => void;
};

export const useOpportunityStore = create<OpportunityStore>()(
  persist(
    (set) => ({
      displayProperties: { ...DEFAULT_OPPORTUNITY_DISPLAY_PROPERTIES },
      grouping: "none",
      ordering: "manual",
      setGrouping: (grouping) => set({ grouping }),
      setOrdering: (ordering) => set({ ordering }),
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
        const saved = persisted as Partial<OpportunityStore>;
        return {
          ...current,
          ...saved,
          displayProperties: {
            ...DEFAULT_OPPORTUNITY_DISPLAY_PROPERTIES,
            ...saved.displayProperties,
          },
        };
      },
      name: "nia-opportunities-display",
    },
  ),
);
