"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Density, SupportedLocale, Theme } from "@/types/user";

export const UI_STORAGE_KEY = "assetsai-ui";

interface UiState {
  theme: Theme;
  density: Density;
  locale: SupportedLocale;
  /** IANA zone used for absolute timestamps. ASSUMPTION: UTC until user settings exist (Q11). */
  timeZone: string;
  railCollapsed: boolean;
  contextPanelOpen: boolean;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  setDensity: (d: Density) => void;
  setLocale: (l: SupportedLocale) => void;
  setRailCollapsed: (v: boolean) => void;
  setContextPanelOpen: (v: boolean) => void;
}

function applyToDocument(theme: Theme, density: Density) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.density = density;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      density: "comfortable",
      locale: "en-US",
      timeZone: "UTC",
      railCollapsed: false,
      contextPanelOpen: true,
      setTheme: (theme) => {
        applyToDocument(theme, get().density);
        set({ theme });
      },
      toggleTheme: () => get().setTheme(get().theme === "dark" ? "light" : "dark"),
      setDensity: (density) => {
        applyToDocument(get().theme, density);
        set({ density });
      },
      setLocale: (locale) => set({ locale }),
      setRailCollapsed: (railCollapsed) => set({ railCollapsed }),
      setContextPanelOpen: (contextPanelOpen) => set({ contextPanelOpen }),
    }),
    {
      name: UI_STORAGE_KEY,
      partialize: (s) => ({
        theme: s.theme,
        density: s.density,
        locale: s.locale,
        railCollapsed: s.railCollapsed,
        contextPanelOpen: s.contextPanelOpen,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) applyToDocument(state.theme, state.density);
      },
    },
  ),
);

/** Inline script for <head>: applies persisted theme/density before first paint (no flash). */
export const THEME_BOOTSTRAP_SCRIPT = `(()=>{try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  UI_STORAGE_KEY,
)})||"{}").state||{};var d=document.documentElement;d.dataset.theme=s.theme==="light"?"light":"dark";d.dataset.density=s.density==="compact"?"compact":"comfortable";}catch(e){}})();`;
