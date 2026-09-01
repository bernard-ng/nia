import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark" | "system";

type AppStore = {
  appMenuOpen: boolean;
  helpMenuOpen: boolean;
  setAppMenuOpen: (open: boolean) => void;
  setHelpMenuOpen: (open: boolean) => void;
  setSidebarMobileOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  sidebarMobileOpen: boolean;
  sidebarOpen: boolean;
  themeMode: ThemeMode;
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      appMenuOpen: false,
      helpMenuOpen: false,
      setAppMenuOpen: (appMenuOpen) => set({ appMenuOpen }),
      setHelpMenuOpen: (helpMenuOpen) => set({ helpMenuOpen }),
      setSidebarMobileOpen: (sidebarMobileOpen) => set({ sidebarMobileOpen }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setThemeMode: (themeMode) => set({ themeMode }),
      sidebarMobileOpen: false,
      sidebarOpen: true,
      themeMode: "dark",
    }),
    {
      name: "nia-app",
      partialize: (state) => ({ sidebarOpen: state.sidebarOpen, themeMode: state.themeMode }),
    },
  ),
);
