import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { HistoryEvent, Message } from "../engine/types";
import { NARRATOR } from "../engine/types";
import { historyRate, toMs, type Mode } from "../engine/timeline";
import { usePlayback } from "../engine/usePlayback";
import { dayKey, formatDate, formatOnClock } from "../engine/clocks";
import { loadEvent } from "../lib/events";
import { navigate } from "../lib/router";
import { Bubble, TypingBubble } from "../components/Bubble";
import { SourceSheet } from "../components/SourceSheet";
import { EndCard } from "./EndCard";

const MODES: { id: Mode; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "catchup", label: "Catch up" },
  { id: "highlights", label: "Highlights" },
];
const SPEEDS = [1, 2, 4];

function initialMode(): Mode {
  const m = new URLSearchParams(location.search).get("mode");
  return m === "live" || m === "highlights" ? m : "catchup";
}

export function Chat({ slug }: { slug: string }) {
  const [event, setEvent] = useState<HistoryEvent | null | undefined>(undefined);
  useEffect(() => {
    loadEvent(slug).then(setEvent).catch(() => setEvent(null));
  }, [slug]);

  if (event === undefined) return <div className="chat-loading">Opening the records…</div>;
  if (event === null)
    return (
      <div className="chat-loading">
        <p>We couldn't find that story.</p>
        <button type="button" className="btn" onClick={() => navigate("/")}>See all stories</button>
      </div>
    );
  return <ChatRoom event={event} />;
}

function useNow(active: boolean, ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [active, ms]);
  return now;
}

function ChatRoom({ event }: { event: HistoryEvent }) {
  const [mode, setModeState] = useState<Mode>(initialMode);
  const pb = usePlayback(event.messages, mode);
  const [sheet, setSheet] = useState<Message | null>(null);
  const members = useMemo(() => new Map(event.members.map((m) => [m.id, m])), [event]);
  const colorOf = (id: string) => Math.max(0, event.members.findIndex((m) => m.id === id)) % 6;
  const primary = event.clocks[0];
  const tragic = event.tone === "tragic";

  const setMode = (m: Mode) => {
    setModeState(m);
    const url = new URL(location.href);
    url.searchParams.set("mode", m);
    history.replaceState(null, "", url);
  };

  // Messages on screen: everything read so far that belongs to this mode's schedule.
  const readUpTo = pb.shown > 0 ? pb.steps[pb.shown - 1].index : -1;
  const inSchedule = useMemo(() => new Set(pb.steps.map((s) => s.index)), [pb.steps]);
  const visible = event.messages
    .map((msg, index) => ({ msg, index }))
    .filter(({ index }) => index <= readUpTo && (mode !== "highlights" || inSchedule.has(index)));

  // History clock: ticks forward from the last message, never past the next one.
  const now = useNow(pb.playing && !pb.done);
  const lastMsg = visible[visible.length - 1]?.msg ?? event.messages[0];
  const nextMsg = pb.steps[pb.shown]?.msg;
  let historyMs = toMs(lastMsg.t);
  if (pb.playing && nextMsg && visible.length) {
    const advanced = (now - pb.lastShownAt) * historyRate(mode) * pb.speed;
    historyMs = Math.min(historyMs + advanced, toMs(nextMsg.t));
  }

  // Stick to the bottom unless the reader scrolled up.
  const listRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastTop = useRef(0);
  const [unseen, setUnseen] = useState(false);
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    // Programmatic scrolls only go down; an upward scroll means the reader is looking back.
    if (el.scrollTop < lastTop.current - 4 && !atBottom) stick.current = false;
    if (atBottom) {
      stick.current = true;
      setUnseen(false);
    }
    lastTop.current = el.scrollTop;
  };
  const scrollToBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
  }, []);
  useLayoutEffect(() => {
    if (stick.current) scrollToBottom();
    else setUnseen(true);
  }, [visible.length, pb.typing, pb.done, scrollToBottom]);

  const waitingLong = !pb.done && pb.playing && pb.remainingMs > 15_000;
  const typingMember = pb.typing ? members.get(pb.typing) : undefined;

  return (
    <div className={`chat tone-${event.tone}`}>
      <header className="chat-head">
        <button type="button" className="icon-btn" onClick={() => navigate("/")} aria-label="Back to all stories">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="chat-title">
          <h1>{event.title}</h1>
          <p className="chat-members">
            {typingMember ? <em>{typingMember.name} is typing…</em> : event.members.map((m) => m.name.split(" ")[0]).join(", ")}
          </p>
        </div>
      </header>
      <div className="chat-clocks" aria-label="Time in history">
        {event.clocks.map((c) => (
          <span key={c.id} className="clock">
            <span className="clock-label">{c.label}</span>
            <span className="clock-time">{formatOnClock(historyMs, c, true)}</span>
          </span>
        ))}
      </div>

      <div className="chat-list" ref={listRef} onScroll={onScroll}>
        <div className="chat-intro">
          <p className="chat-intro-date">{event.dateLabel}</p>
          <p>{event.subtitle}</p>
          <p className="chat-intro-rule">Every message is from the original record. Tap one to see its source.</p>
        </div>
        {visible.map(({ msg }, i) => {
          const prev = visible[i - 1]?.msg;
          const newDay = !prev || dayKey(prev.t) !== dayKey(msg.t);
          const showName = !prev || prev.from !== msg.from || prev.from === NARRATOR || newDay;
          return (
            <div key={msg.id} className="msg-wrap">
              {newDay && <div className="day-pill">{formatDate(msg.t, primary)}</div>}
              <Bubble msg={msg} member={members.get(msg.from)} colorIndex={colorOf(msg.from)} clock={primary} showName={showName} tragic={tragic} onOpenSource={setSheet} />
            </div>
          );
        })}
        {pb.typing && <TypingBubble member={typingMember} colorIndex={colorOf(pb.typing)} />}
        {pb.done && <EndCard event={event} onRestart={pb.restart} />}
      </div>

      {unseen && !pb.done && (
        <button type="button" className="unseen-pill" onClick={() => { stick.current = true; setUnseen(false); scrollToBottom(); }}>
          New messages ↓
        </button>
      )}

      {waitingLong && nextMsg && (
        <div className="skip-chip" role="status">
          <span>
            Next message at {formatOnClock(toMs(nextMsg.t), primary)} · in {formatWait(pb.remainingMs)}
          </span>
          <button type="button" onClick={pb.next}>Skip ahead</button>
        </div>
      )}

      <footer className="controls">
        <div className="modes" role="radiogroup" aria-label="Playback mode">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} className={mode === m.id ? "on" : ""} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="transport">
          <button type="button" className="icon-btn" onClick={pb.playing ? pb.pause : pb.play} disabled={pb.done} aria-label={pb.playing ? "Pause" : "Play"}>
            {pb.playing ? (
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
            )}
          </button>
          <button type="button" className="icon-btn" onClick={pb.next} disabled={pb.done} aria-label="Next message">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 5l9 7-9 7zM18 5v14" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className="speed" onClick={() => pb.setSpeed(SPEEDS[(SPEEDS.indexOf(pb.speed) + 1) % SPEEDS.length])} aria-label={`Speed ${pb.speed}x`}>
            {pb.speed}×
          </button>
        </div>
        <div className="progress" aria-hidden>
          <span style={{ width: `${(pb.shown / Math.max(1, pb.steps.length)) * 100}%` }} />
        </div>
      </footer>

      {sheet && <SourceSheet msg={sheet} member={members.get(sheet.from)} clocks={event.clocks} onClose={() => setSheet(null)} />}
    </div>
  );
}

function formatWait(ms: number) {
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
}
