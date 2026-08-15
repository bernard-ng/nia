import { create } from "zustand";
import { persist } from "zustand/middleware";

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
import type { ApplicationStatus } from "~/features/workspace/domain/types";

export type ThemeMode = "light" | "dark" | "system";
export type ApplicationStore = {
  sidebarOpen: boolean;
  sidebarMobileOpen: boolean;
  workspaceMenuOpen: boolean;
  helpMenuOpen: boolean;
  createApplicationOpen: boolean;
  teamExpanded: boolean;
  themeMode: ThemeMode;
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
  setSidebarOpen: (open: boolean) => void;
  setSidebarMobileOpen: (open: boolean) => void;
  setWorkspaceMenuOpen: (open: boolean) => void;
  setHelpMenuOpen: (open: boolean) => void;
  setCreateApplicationOpen: (open: boolean) => void;
  setTeamExpanded: (open: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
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
      helpMenuOpen: false,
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
      setHelpMenuOpen: (helpMenuOpen) => set({ helpMenuOpen }),
      setOrdering: (ordering) => set({ ordering }),
      setShowEmptyGroups: (showEmptyGroups) => set({ showEmptyGroups }),
      setSidebarMobileOpen: (sidebarMobileOpen) => set({ sidebarMobileOpen }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setTeamExpanded: (teamExpanded) => set({ teamExpanded }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setWorkspaceMenuOpen: (workspaceMenuOpen) => set({ workspaceMenuOpen }),
      showEmptyGroups: false,
      sidebarMobileOpen: false,
      sidebarOpen: true,
      teamExpanded: true,
      themeMode: "dark",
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
      workspaceMenuOpen: false,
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
        sidebarOpen: state.sidebarOpen,
        teamExpanded: state.teamExpanded,
        themeMode: state.themeMode,
      }),
    },
  ),
);
