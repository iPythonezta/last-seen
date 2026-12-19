import { NARRATOR, type Message } from "./types";

export type Mode = "live" | "catchup" | "highlights";

export interface Step {
  /** Index into the event's messages array. */
  index: number;
  msg: Message;
  /** Real milliseconds to wait (at 1x) after the previous step before this message appears. */
  waitMs: number;
  /** Last part of the wait during which typing dots show. 0 for narrator lines. */
  typingMs: number;
}

/**
 * Reading pace at 1x. Readers found the first pace too fast (they kept missing messages and settled on 0.5x),
 * so every reading-time figure below is twice the original; 0.5x, 2x and 4x scale from this new 1x.
 */
const PACE = 2;
export const FIRST_WAIT_MS = 700;
export const MIN_READ_MS = 1200 * PACE;
export const MAX_READ_MS = 6000 * PACE;
export const CATCHUP_MAX_GAP_MS = 6000 * PACE;
/** Catch up: 1 minute of reading = 1 hour of history. */
export const CATCHUP_RATE = 60;

export const toMs = (t: string) => Date.parse(t + "Z");

/** Time a reader needs for a message before the next one should arrive. */
export function readMs(m: Message): number {
  if (m.type === "image") return 2800 * PACE;
  if (m.type === "audio") return Math.min(MAX_READ_MS, Math.max(MIN_READ_MS, (m.media?.durationSec ?? 3) * 1000));
  const n = (m.text ?? "").split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_READ_MS, Math.max(MIN_READ_MS, (n / 5) * 1000 * PACE)); // ~150 words a minute
}

function typingFor(m: Message, waitMs: number): number {
  if (m.from === NARRATOR || m.type === "join" || m.type === "leave" || m.type === "note") return 0;
  const len = (m.text ?? "").length;
  return Math.round(Math.min(2500 * PACE, (500 + len * 25) * PACE, waitMs * 0.7));
}

/** How many history-milliseconds pass per real millisecond while waiting, per mode. */
export function historyRate(mode: Mode): number {
  return mode === "live" ? 1 : mode === "catchup" ? CATCHUP_RATE : 0;
}

/**
 * Which message indices Highlights mode plays: highlights, plus the narrator lines right around each
 * (the one before sets the scene, the one after explains what was just said).
 */
export function highlightIndices(messages: Message[]): number[] {
  const out: number[] = [];
  messages.forEach((m, i) => {
    const next = messages[i + 1];
    const prev = messages[i - 1];
    if (m.highlight || (m.from === NARRATOR && (next?.highlight || prev?.highlight))) out.push(i);
  });
  return out;
}

export function buildSchedule(messages: Message[], mode: Mode): Step[] {
  const indices = mode === "highlights" ? highlightIndices(messages) : messages.map((_, i) => i);
  const steps: Step[] = [];
  let prevShowAt = 0;
  const t0 = messages.length ? toMs(messages[indices[0]]?.t ?? messages[0].t) : 0;

  indices.forEach((index, n) => {
    const msg = messages[index];
    let waitMs: number;
    if (n === 0) {
      waitMs = FIRST_WAIT_MS;
    } else {
      const prev = messages[indices[n - 1]];
      const floor = readMs(prev);
      if (mode === "live") {
        // Stay pinned to the real clock; reading floors only push later, then the clock catches up.
        const target = FIRST_WAIT_MS + (toMs(msg.t) - t0);
        waitMs = Math.max(floor, target - prevShowAt);
      } else if (mode === "catchup") {
        const gap = (toMs(msg.t) - toMs(prev.t)) / CATCHUP_RATE;
        waitMs = Math.max(floor, Math.min(gap, CATCHUP_MAX_GAP_MS));
      } else {
        waitMs = floor + 400 * PACE;
      }
    }
    prevShowAt += waitMs;
    steps.push({ index, msg, waitMs: Math.round(waitMs), typingMs: typingFor(msg, waitMs) });
  });
  return steps;
}

/** Total real playing time of a schedule at 1x, in ms. */
export function scheduleLength(steps: Step[]): number {
  return steps.reduce((s, x) => s + x.waitMs, 0);
}
