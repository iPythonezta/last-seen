import { useSyncExternalStore } from "react";

// Which chats the reader has read to the end, kept on this device only.
const KEY = "lastseen-finished";
const listeners = new Set<() => void>();

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

let finished: string[] = load();

export function markFinished(slug: string) {
  if (finished.includes(slug)) return;
  finished = [...finished, slug];
  try {
    localStorage.setItem(KEY, JSON.stringify(finished));
  } catch {
    /* private mode: progress just won't persist */
  }
  listeners.forEach((l) => l());
}

export function useFinished(): string[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => finished,
  );
}
