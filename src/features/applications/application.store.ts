import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { ApplicationStatus } from "~/features/applications/application.contracts";
import {
  type ApplicationBreakdownTab,
  type ApplicationDisplayProperty,
  type ApplicationGrouping,
  type ApplicationIssue,
  type ApplicationOrdering,
  type ApplicationPanel,
  type CompletedApplicationsFilter,
  DEFAULT_APPLICATION_DISPLAY_PROPERTIES,
} from "~/features/applications/model/application-view-model";

export type ApplicationStore = {
  createApplicationOpen: boolean;
  applications: ApplicationIssue[];
  applicationSourceKey: string;
  openApplicationPanel: ApplicationPanel | null;
  applicationSearchOpen: boolean;
  breakdownTab: ApplicationBreakdownTab;
  grouping: ApplicationGrouping;
  ordering: ApplicationOrdering;
  completedApplications: CompletedApplicationsFilter;
  showEmptyGroups: boolean;
  displayProperties: Record<ApplicationDisplayProperty, boolean>;
  setCreateApplicationOpen: (open: boolean) => void;
  hydrateApplications: (applications: ApplicationIssue[], sourceKey: string) => void;
  addApplication: (application: ApplicationIssue) => void;
  moveApplication: (id: string, status: ApplicationStatus) => void;
  togglePanel: (panel: ApplicationPanel) => void;
  setApplicationSearchOpen: (open: boolean) => void;
  closeApplicationPanel: () => void;
  closePanel: () => void;
  setBreakdownTab: (tab: ApplicationBreakdownTab) => void;
  setGrouping: (grouping: ApplicationGrouping) => void;
  setOrdering: (ordering: ApplicationOrdering) => void;
  setCompletedApplications: (completed: CompletedApplicationsFilter) => void;
  setShowEmptyGroups: (show: boolean) => void;
  toggleDisplayProperty: (property: ApplicationDisplayProperty) => void;
  resetDisplaySettings: () => void;
};

export const useApplicationStore = create<ApplicationStore>()(
  persist(
    (set) => ({
      addApplication: (application) =>
        set((state) => ({ applications: [application, ...state.applications] })),
      applicationSearchOpen: false,
      applicationSourceKey: "",
      applications: [],
      breakdownTab: "priorities",
      closeApplicationPanel: () => set({ openApplicationPanel: null }),
      closePanel: () => set({ openApplicationPanel: null }),
      completedApplications: "all",
      createApplicationOpen: false,
      displayProperties: { ...DEFAULT_APPLICATION_DISPLAY_PROPERTIES },
      grouping: "status",
      hydrateApplications: (applications, applicationSourceKey) =>
        set({ applicationSourceKey, applications }),
      moveApplication: (id, status) =>
        set((state) => ({
          applications: state.applications.map((application) =>
            application.id === id ? { ...application, status } : application,
          ),
        })),
      openApplicationPanel: null,
      ordering: "priority",
      resetDisplaySettings: () =>
        set({
          completedApplications: "all",
          displayProperties: { ...DEFAULT_APPLICATION_DISPLAY_PROPERTIES },
          grouping: "status",
          ordering: "priority",
          showEmptyGroups: false,
        }),
      setApplicationSearchOpen: (applicationSearchOpen) => set({ applicationSearchOpen }),
      setBreakdownTab: (breakdownTab) => set({ breakdownTab }),
      setCompletedApplications: (completedApplications) => set({ completedApplications }),
      setCreateApplicationOpen: (createApplicationOpen) => set({ createApplicationOpen }),
      setGrouping: (grouping) => set({ grouping }),
      setOrdering: (ordering) => set({ ordering }),
      setShowEmptyGroups: (showEmptyGroups) => set({ showEmptyGroups }),
      showEmptyGroups: false,
      toggleDisplayProperty: (property) =>
        set((state) => ({
          displayProperties: {
            ...state.displayProperties,
            [property]: !state.displayProperties[property],
          },
        })),
      togglePanel: (panel) =>
        set((state) => ({
          openApplicationPanel: state.openApplicationPanel === panel ? null : panel,
        })),
    }),
    {
      merge: (persisted, current) => {
        const saved = persisted as Partial<ApplicationStore>;
        return {
          ...current,
          ...saved,
          displayProperties: {
            ...DEFAULT_APPLICATION_DISPLAY_PROPERTIES,
            ...saved.displayProperties,
          },
        };
      },
      name: "nia-application",
      partialize: (state) => ({
        breakdownTab: state.breakdownTab,
        completedApplications: state.completedApplications,
        displayProperties: state.displayProperties,
        grouping: state.grouping,
        ordering: state.ordering,
        showEmptyGroups: state.showEmptyGroups,
      }),
    },
  ),
);
