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
  // Date-only clocks: short "10 May" in bubbles, the full date where detail is asked for (header, source sheet).
  if (clock.dateOnly) return withSeconds ? dateLabel(d) : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const h = d.getUTCHours();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(d.getUTCMinutes())}${withSeconds ? ":" + pad(d.getUTCSeconds()) : ""} ${h < 12 ? "am" : "pm"}`;
}

export function formatTime(t: string, clock: Clock, approx = false, withSeconds = false): string {
  return (approx ? "~" : "") + formatOnClock(toMs(t), clock, withSeconds);
}

export function formatDate(t: string, clock?: Clock): string {
  return dateLabel(new Date(toMs(t) + (clock?.offsetMinutes ?? 0) * 60_000));
}

function dateLabel(d: Date): string {
  const y = d.getUTCFullYear();
  // Before AD 1 the weekday means nothing; astronomical year 0 is 1 BC.
  if (y <= 0) return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${1 - y} BC`;
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${y}`;
}

export function dayKey(t: string): string {
  return t.split("T")[0];
}

/** How much history a gap covers, in words: "3 hours later", "2 years later". */
export function formatGap(ms: number): string {
  const min = ms / 60_000;
  const unit = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"} later`;
  if (min < 1) return "moments later";
  if (min < 60) return unit(Math.round(min), "minute");
  if (min < 60 * 24) return unit(Math.round(min / 60), "hour");
  if (min < 60 * 24 * 45) return unit(Math.round(min / 1440), "day");
  if (min < 60 * 24 * 365) return unit(Math.round(min / 43_830), "month");
  return unit(Math.round(min / 525_960), "year");
}
