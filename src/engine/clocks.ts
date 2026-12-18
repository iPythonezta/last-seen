import type { Clock } from "./types";
import { toMs } from "./timeline";

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Format a history instant (ms, naive-as-UTC in the first clock) on a given clock. */
export function formatOnClock(ms: number, clock: Clock, withSeconds = false): string {
  if (clock.elapsedFrom) {
    const s = Math.max(0, Math.floor((ms - toMs(clock.elapsedFrom)) / 1000));
    return `${pad(Math.floor(s / 3600), 3)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }
  const d = new Date(ms + (clock.offsetMinutes ?? 0) * 60_000);
  const h = d.getUTCHours();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(d.getUTCMinutes())}${withSeconds ? ":" + pad(d.getUTCSeconds()) : ""} ${h < 12 ? "am" : "pm"}`;
}

export function formatTime(t: string, clock: Clock, approx = false, withSeconds = false): string {
  return (approx ? "~" : "") + formatOnClock(toMs(t), clock, withSeconds);
}

export function formatDate(t: string, clock?: Clock): string {
  const d = new Date(toMs(t) + (clock?.offsetMinutes ?? 0) * 60_000);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function dayKey(t: string): string {
  return t.slice(0, 10);
}
