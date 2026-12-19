import { useSyncExternalStore } from "react";
import type { Mode } from "../engine/timeline";

/**
 * Reading progress per chat, kept on this device only.
 * We store the id of the last message read (not its position), so progress survives
 * edits to an event: if that message is removed, the chat simply starts again.
 */
export interface Progress {
  lastId: string | null;
  /** Messages read so far, for unread counts. */
  read: number;
  finished: boolean;
  mode?: Mode;
}

const KEY = "lastseen-progress-v1";
const MODES: Mode[] = ["live", "catchup", "highlights"];
const listeners = new Set<() => void>();

function valid(p: unknown): p is Progress {
  if (!p || typeof p !== "object") return false;
  const v = p as Record<string, unknown>;
  return (
    (v.lastId === null || typeof v.lastId === "string") &&
    typeof v.read === "number" && v.read >= 0 &&
    typeof v.finished === "boolean" &&
    (v.mode === undefined || MODES.includes(v.mode as Mode))
  );
}

function load(): Record<string, Progress> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!raw || typeof raw !== "object") return {};
    return Object.fromEntries(Object.entries(raw).filter(([, p]) => valid(p))) as Record<string, Progress>;
  } catch {
    return {};
  }
}

let all: Record<string, Progress> = load();

function commit(next: Record<string, Progress>) {
  all = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode or full storage: progress lasts for this visit only */
  }
  listeners.forEach((l) => l());
}

export function getProgress(slug: string): Progress | undefined {
  return all[slug];
}

export function saveProgress(slug: string, p: Progress) {
  const cur = all[slug];
  if (cur && cur.lastId === p.lastId && cur.read === p.read && cur.finished === p.finished && cur.mode === p.mode) return;
  commit({ ...all, [slug]: p });
}

export function clearProgress(slug: string) {
  if (!(slug in all)) return;
  const { [slug]: _, ...rest } = all;
  commit(rest);
}

/** Unread messages left in a chat. */
export function unreadOf(slug: string, total: number, map: Record<string, Progress>): number {
  const p = map[slug];
  if (!p) return total;
  return p.finished ? 0 : Math.max(0, total - p.read);
}

export function useProgress(): Record<string, Progress> {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => all,
  );
}
