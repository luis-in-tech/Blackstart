"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

export type BlackstartTheme = "dark" | "light";

export const THEME_STORAGE_KEY = "blackstart-theme";
export const DEFAULT_THEME: BlackstartTheme = "dark";
const THEME_CHANGE_EVENT = "blackstart-theme-change";

/**
 * Normalize raw persisted or DOM theme attribute strings to a valid BlackstartTheme.
 */
export function normalizeTheme(value: string | null | undefined): BlackstartTheme {
  return value === "light" ? "light" : "dark";
}

function getThemeSnapshot(): BlackstartTheme {
  if (typeof document === "undefined") {
    return DEFAULT_THEME;
  }
  return normalizeTheme(document.documentElement.getAttribute("data-theme"));
}

function getServerThemeSnapshot(): BlackstartTheme {
  return DEFAULT_THEME;
}

function subscribeToTheme(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      const synced = normalizeTheme(event.newValue);
      document.documentElement.setAttribute("data-theme", synced);
      callback();
    }
  };

  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * Persist and apply the active Blackstart theme without forcing React state duplication.
 */
export function setTheme(nextTheme: BlackstartTheme): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", nextTheme);
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage quota / restricted context errors
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }
}

/**
 * Toggle between the default carbon Black ("dark") and White ("light") palettes.
 */
export function toggleTheme(): void {
  const current = getThemeSnapshot();
  setTheme(current === "dark" ? "light" : "dark");
}

/**
 * Synchronize initial client DOM data-theme attribute from storage on mount.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === "light" || stored === "dark") {
        if (document.documentElement.getAttribute("data-theme") !== stored) {
          document.documentElement.setAttribute("data-theme", stored);
          window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
        }
      }
    } catch {
      // Preserve default dark attribute when storage is blocked
    }
  }, []);

  return children;
}

/**
 * Reactive hook exposing the current Blackstart theme and mutators.
 */
export function useBlackstartTheme(): {
  theme: BlackstartTheme;
  setTheme: (next: BlackstartTheme) => void;
  toggleTheme: () => void;
} {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );

  return { theme, setTheme, toggleTheme };
}

