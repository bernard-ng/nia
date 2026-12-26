import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { ApplicationDisplay } from "./model/application-view-model";

export type ApplicationDisplayProperty =
  | "deadline"
  | "id"
  | "locale"
  | "nextAction"
  | "organization"
  | "priority"
  | "progress"
  | "status"
  | "type";

export type ApplicationDisplaySettings = ApplicationDisplay & {
  properties: Record<ApplicationDisplayProperty, boolean>;
};

type ApplicationDisplayStore = ApplicationDisplaySettings & {
  change: (settings: Partial<ApplicationDisplay>) => void;
  reset: () => void;
  toggleProperty: (property: ApplicationDisplayProperty) => void;
};

export const defaultApplicationDisplay: ApplicationDisplaySettings = {
  grouping: "status",
  ordering: "priority",
  properties: {
    deadline: true,
    id: true,
    locale: true,
    nextAction: false,
    organization: true,
    priority: true,
    progress: true,
    status: true,
    type: true,
  },
  showClosed: true,
  showEmptyGroups: false,
};

/** How this browser shows the applications. The applications themselves live in the query cache. */
export const useApplicationDisplay = create<ApplicationDisplayStore>()(
  persist(
    (set) => ({
      ...defaultApplicationDisplay,
      change: (settings) => set(settings),
      reset: () => set(defaultApplicationDisplay),
      toggleProperty: (property) =>
        set(({ properties }) => ({
          properties: { ...properties, [property]: !properties[property] },
        })),
    }),
    {
      name: "nia-application-display",
      partialize: ({ grouping, ordering, properties, showClosed, showEmptyGroups }) => ({
        grouping,
        ordering,
        properties,
        showClosed,
        showEmptyGroups,
      }),
    },
  ),
);
