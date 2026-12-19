import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const KEY = "lastseen-theme";
const listeners = new Set<() => void>();

// Light is the default; dark only when the reader picks it.
function read(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

let current: Theme = read();

export function applyTheme() {
  document.documentElement.dataset.theme = current;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", current === "dark" ? "#202c33" : "#ffffff");
}

export function toggleTheme() {
  current = current === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* private mode: theme just won't persist */
  }
  applyTheme();
  listeners.forEach((l) => l());
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
