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
 * Reading pace at 1x: a short pause plus about 220 words a minute, counting every word on screen
 * (narrator context, photo captions), so short lines don't flash past and long ones get their time. In Catch up, a quiet stretch of history adds at most a few seconds of empty
 * chat beyond the reading time; longer silences are shown by the clock and day dividers instead.
 */
export const FIRST_WAIT_MS = 700;
export const MIN_READ_MS = 2000;
export const MAX_READ_MS = 22000;
export const CATCHUP_MAX_GAP_MS = 6000;
const PAUSE_MS = 1000;
const MS_PER_WORD = 270;
/** Extra time to look at a photo, on top of reading its text and caption. */
const IMAGE_LOOK_MS = 2500;
/** Catch up: 1 minute of reading = 1 hour of history. */
export const CATCHUP_RATE = 60;

export const toMs = (t: string) => Date.parse(t + "Z");

/** Time a reader needs for a message before the next one should arrive. */
export function readMs(m: Message): number {
  if (m.type === "audio") return Math.min(MAX_READ_MS, Math.max(MIN_READ_MS, (m.media?.durationSec ?? 3) * 1000));
  const n = [m.text, m.media?.caption].filter(Boolean).join(" ").split(/\s+/).filter(Boolean).length;
  const look = m.type === "image" ? IMAGE_LOOK_MS : 0;
  return Math.min(MAX_READ_MS, Math.max(MIN_READ_MS, PAUSE_MS + look + n * MS_PER_WORD));
}

function typingFor(m: Message, waitMs: number): number {
  if (m.from === NARRATOR || m.type === "join" || m.type === "leave" || m.type === "note") return 0;
  const len = (m.text ?? "").length;
  return Math.round(Math.min(3500, 800 + len * 30, waitMs * 0.6));
}

/** How many history-milliseconds pass per real millisecond while waiting, per mode. */
export function historyRate(mode: Mode): number {
  return mode === "live" ? 1 : mode === "catchup" ? CATCHUP_RATE : 0;
}

/** Narrator lines kept just before each highlight, to set the scene. */
const CONTEXT_BEFORE = 2;
/** Opening narrator lines always kept: they set up the whole story. */
const OPENING = 3;

/**
 * Which message indices Highlights mode plays: highlights, plus the narrator lines right around each
 * (up to two just before set the scene, the one after explains what was just said), and the story's
 * opening narrator lines.
 */
export function highlightIndices(messages: Message[]): number[] {
  const keep = new Set<number>();
  for (let i = 0; i < OPENING && messages[i]?.from === NARRATOR; i++) keep.add(i);
  messages.forEach((m, i) => {
    if (!m.highlight) return;
    keep.add(i);
    for (let j = i - 1; j >= 0 && j >= i - CONTEXT_BEFORE && messages[j].from === NARRATOR; j--) keep.add(j);
    if (messages[i + 1]?.from === NARRATOR) keep.add(i + 1);
  });
  return [...keep].sort((a, b) => a - b);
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
        waitMs = floor + 700;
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
