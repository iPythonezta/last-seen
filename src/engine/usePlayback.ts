import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildSchedule, FIRST_WAIT_MS, type Mode, type Step } from "./timeline";
import type { Message } from "./types";

export interface Playback {
  steps: Step[];
  /** Number of steps already shown. */
  shown: number;
  /** Member id currently "typing", if any. */
  typing: string | null;
  playing: boolean;
  speed: number;
  done: boolean;
  /** Real ms (at current speed) until the next message, when waiting. */
  remainingMs: number;
  /** Real timestamp when the last message appeared (for ticking clocks). */
  lastShownAt: number;
  /** Index (in the event's messages) of the last message read, or -1. Kept across mode switches. */
  readIndex: number;
  play: () => void;
  pause: () => void;
  next: () => void;
  setSpeed: (s: number) => void;
  restart: () => void;
  /** Show everything up to and including this message index at once, and pause there. */
  jumpTo: (index: number) => void;
}

/**
 * Plays a schedule step by step. Changing mode keeps the reader's place:
 * playback resumes at the first step of the new schedule not already read.
 * `resumeIndex` restores a saved place: everything up to it counts as read.
 */
export function usePlayback(messages: Message[], mode: Mode, resumeIndex = -1): Playback {
  const steps = useMemo(() => buildSchedule(messages, mode), [messages, mode]);
  const [shown, setShown] = useState(() => {
    const i = steps.findIndex((s) => s.index > resumeIndex);
    return i === -1 ? steps.length : i;
  });
  const [readIndex, setReadIndex] = useState(resumeIndex);
  const [typing, setTyping] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [lastShownAt, setLastShownAt] = useState(() => Date.now());
  const [remainingMs, setRemainingMs] = useState(0);

  // What is left (in 1x ms) of the wait for a given step, kept across pause and speed changes.
  const waitLeft = useRef<{ steps: Step[]; shown: number; ms: number } | null>(null);
  const lastIndexRead = useRef(resumeIndex);

  // Keep the reader's place across mode switches. The new position is used for this render too: the
  // old one can point past the end of a shorter schedule (Catch up -> Highlights).
  const prevSteps = useRef(steps);
  let shownNow = shown;
  if (prevSteps.current !== steps) {
    const readUpTo = lastIndexRead.current;
    prevSteps.current = steps;
    const resumeAt = steps.findIndex((s) => s.index > readUpTo);
    shownNow = resumeAt === -1 ? steps.length : resumeAt;
    if (shownNow !== shown) setShown(shownNow);
    // The next message of the new mode comes promptly, not after the full gap from the previous one.
    waitLeft.current = { steps, shown: shownNow, ms: FIRST_WAIT_MS };
  }

  const done = shownNow >= steps.length;

  useEffect(() => {
    if (done || !playing) {
      setTyping(null);
      return;
    }
    const step = steps[shown];
    const saved = waitLeft.current;
    const base = saved && saved.steps === steps && saved.shown === shown ? saved.ms : step.waitMs;
    const total = base / speed;
    const typingMs = step.typingMs / speed;
    const start = Date.now();
    setRemainingMs(total);

    const showTyping = () => setTyping(step.typingMs > 0 ? step.msg.from : null);
    const typingTimer = total - typingMs > 0 ? window.setTimeout(showTyping, total - typingMs) : (showTyping(), 0);
    const tick = window.setInterval(() => setRemainingMs(Math.max(0, total - (Date.now() - start))), 500);
    let fired = false;
    const showTimer = window.setTimeout(() => {
      fired = true;
      waitLeft.current = null;
      lastIndexRead.current = step.index;
      setReadIndex(step.index);
      setTyping(null);
      setLastShownAt(Date.now());
      setShown((n) => n + 1);
    }, total);

    return () => {
      // Remember what is left of this wait (in 1x ms) in case we are pausing.
      // (Not after a mode switch: the new schedule has already set its own wait.)
      if (!fired && prevSteps.current === steps) waitLeft.current = { steps, shown, ms: Math.max(0, (total - (Date.now() - start)) * speed) };
      window.clearTimeout(typingTimer);
      window.clearTimeout(showTimer);
      window.clearInterval(tick);
    };
  }, [steps, shown, playing, speed, done]);

  const next = useCallback(() => {
    if (shown >= steps.length) return;
    waitLeft.current = null;
    lastIndexRead.current = steps[shown].index;
    setReadIndex(steps[shown].index);
    setTyping(null);
    setLastShownAt(Date.now());
    setShown(shown + 1);
  }, [shown, steps]);

  const restart = useCallback(() => {
    waitLeft.current = null;
    lastIndexRead.current = -1;
    setReadIndex(-1);
    setShown(0);
    setPlaying(true);
  }, []);

  const jumpTo = useCallback((index: number) => {
    waitLeft.current = null;
    lastIndexRead.current = index;
    setReadIndex(index);
    setTyping(null);
    setLastShownAt(Date.now());
    const i = steps.findIndex((s) => s.index > index);
    setShown(i === -1 ? steps.length : i);
    setPlaying(false);
  }, [steps]);

  return {
    steps, shown: shownNow, typing, playing, speed, done, remainingMs, lastShownAt, readIndex, jumpTo,
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    next,
    setSpeed,
    restart,
  };
}
