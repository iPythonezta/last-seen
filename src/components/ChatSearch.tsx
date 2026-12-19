import { useEffect, useMemo, useRef } from "react";
import type { Clock, HistoryEvent } from "../engine/types";
import { formatDate, formatTime } from "../engine/clocks";

const MAX_RESULTS = 60;

/**
 * Search bar that covers the chat header, with a results list over the chat.
 * Finds words in every message of the chat, read or not; picking one jumps there.
 */
export function ChatSearch({
  event, query, setQuery, readUpTo, clock, nameOf, onPick, onClose,
}: {
  event: HistoryEvent;
  query: string;
  setQuery: (q: string) => void;
  /** Index of the last message already on screen. */
  readUpTo: number;
  clock: Clock;
  nameOf: (memberId: string) => string;
  onPick: (index: number) => void;
  onClose: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const needle = query.trim().toLowerCase();
  const hits = useMemo(() => {
    if (needle.length < 2) return [];
    const out: { index: number; text: string; at: number }[] = [];
    event.messages.forEach((m, index) => {
      if (out.length >= MAX_RESULTS) return;
      const text = [m.text, m.media?.alt].filter(Boolean).join(" ");
      const at = text.toLowerCase().indexOf(needle);
      if (at >= 0) out.push({ index, text, at });
      else if (nameOf(m.from).toLowerCase().includes(needle) && text) out.push({ index, text, at: -1 });
    });
    return out;
  }, [event, needle, nameOf]);

  return (
    <>
      <div className="chat-search" role="search">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" fill="currentColor" /></svg>
        </button>
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search this chat"
          aria-label="Search this chat"
        />
      </div>
      <div className="search-results" aria-live="polite">
        {needle.length < 2 ? (
          <p className="search-hint">Type a word or a name to find it anywhere in this chat, including messages you haven't reached yet.</p>
        ) : hits.length === 0 ? (
          <p className="search-hint">No messages with “{query.trim()}”.</p>
        ) : (
          <ul>
            {hits.map(({ index, text, at }) => {
              const m = event.messages[index];
              // A window of text around the match, so the matched word is always visible.
              const from = at > 40 ? at - 30 : 0;
              const shown = (from > 0 ? "…" : "") + text.slice(from, from + 160) + (text.length > from + 160 ? "…" : "");
              const mark = at >= 0 ? (from > 0 ? at - from + 1 : at) : -1;
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => onPick(index)}>
                    <span className="sr-top">
                      <strong>{nameOf(m.from)}</strong>
                      <span>{formatDate(m.t, clock)}, {formatTime(m.t, clock, m.approx)}</span>
                    </span>
                    <span className="sr-text">
                      {mark >= 0 ? (
                        <>
                          {shown.slice(0, mark)}
                          <mark>{shown.slice(mark, mark + needle.length)}</mark>
                          {shown.slice(mark + needle.length)}
                        </>
                      ) : shown}
                    </span>
                    {index > readUpTo && <span className="sr-ahead">Not reached yet</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
