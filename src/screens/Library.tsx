import { useState } from "react";
import { library } from "../lib/events";
import { navigate } from "../lib/router";
import { unreadOf, useProgress } from "../lib/progress";
import type { EventSummary } from "../engine/types";
import { ThemeToggle } from "../components/ThemeToggle";
import { HISTORIAN, useHistorian } from "../lib/historian";
import { HistorianFab } from "./Historian";
import { useWide } from "../lib/useWide";

function HistorianRow({ active }: { active: boolean }) {
  const h = useHistorian();
  const last = [...h.turns].reverse().find((t) => t.role === "historian");
  return (
    <li>
      <a
        className={`chat-row h-pinned${active ? " is-active" : ""}`}
        aria-current={active ? "page" : undefined}
        href="/historian"
        onClick={(ev) => {
          ev.preventDefault();
          navigate("/historian");
        }}
      >
        <img className="row-icon" src={HISTORIAN.avatar} alt="" />
        <span className="row-main">
          <span className="row-top">
            <span className="row-title">{HISTORIAN.name} · {HISTORIAN.role}</span>
            <span className="row-date h-pin">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path d="M16 3l5 5-2 1-3 3 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 3-3z" fill="currentColor" /></svg>
              AI
            </span>
          </span>
          <span className="row-bottom">
            <span className="row-preview">
              {last ? <><span className="row-from">{HISTORIAN.name}: </span>{last.text}</> : "Unsure about something? Ask me. I answer only from the records."}
            </span>
          </span>
        </span>
      </a>
    </li>
  );
}

type Filter = "all" | "unread" | "read";
const BANNER_KEY = "lastseen-banner-closed";

function open(slug: string) {
  navigate(`/e/${slug}`);
}

function ChatRow({ e, active, unread }: { e: EventSummary; active: boolean; unread: number }) {
  return (
    <li>
      <a
        className={`chat-row${active ? " is-active" : ""}${unread > 0 ? " is-unread" : ""}`}
        aria-current={active ? "page" : undefined}
        href={`/e/${e.slug}`}
        onClick={(ev) => {
          ev.preventDefault();
          open(e.slug);
        }}
      >
        {e.iconSrc ? <img className="row-icon" src={e.iconSrc} alt="" /> : <span className="row-icon" aria-hidden />}
        <span className="row-main">
          <span className="row-top">
            <span className="row-title">{e.title}</span>
            <span className="row-date">{e.dateLabel}</span>
          </span>
          <span className="row-bottom">
            <span className="row-preview">
              {e.preview ? (
                <>
                  <span className="row-from">{e.preview.from}: </span>
                  {e.preview.text}
                </>
              ) : (
                e.subtitle
              )}
            </span>
            {unread > 0 && <span className="row-badge" aria-label={`${unread} unread messages`}>{unread}</span>}
          </span>
        </span>
      </a>
    </li>
  );
}

export function Library({ activeSlug }: { activeSlug?: string }) {
  const progress = useProgress();
  const wide = useWide();
  const unread = (e: EventSummary) => unreadOf(e.slug, e.messageCount, progress);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [banner, setBanner] = useState(() => {
    try {
      return localStorage.getItem(BANNER_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const closeBanner = () => {
    setBanner(false);
    try {
      localStorage.setItem(BANNER_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const unreadCount = library.filter((e) => unread(e) > 0).length;
  const needle = q.trim().toLowerCase();
  const rows = library.filter((e) => {
    if (filter === "unread" && unread(e) === 0) return false;
    if (filter === "read" && unread(e) > 0) return false;
    return !needle || `${e.title} ${e.subtitle} ${e.dateLabel}`.toLowerCase().includes(needle);
  });

  const chip = (f: Filter, label: string, count?: number) => (
    <button type="button" className={`chip${filter === f ? " is-on" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
      {label}
      {count ? <span className="chip-count">{count}</span> : null}
    </button>
  );

  return (
    <div className="library">
      <header className="lib-bar">
        <h1><img className="lib-logo" src="/favicon.svg" alt="" width="28" height="28" />WasApp</h1>
        <ThemeToggle />
      </header>

      <div className="lib-search">
        <label className="search-field">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M10.5 4a6.5 6.5 0 0 1 5.2 10.4l4.4 4.4-1.4 1.4-4.4-4.4A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" fill="currentColor" /></svg>
          <input type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Search chats" aria-label="Search chats" />
        </label>
        <div className="chips" role="group" aria-label="Filter chats">
          {chip("all", "All")}
          {chip("unread", "Unread", unreadCount)}
          {chip("read", "Read")}
        </div>
      </div>

      <main className="lib-main">
        {banner && (
          <div className="lib-banner">
            <span className="lib-banner-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
            </span>
            <div className="lib-banner-text">
              <strong>Group chats from history</strong>
              <p>
                Messages arrive when they were really sent, in the words of the people who were there. We never invent
                words for real people. Context comes only from the Narrator.
              </p>
            </div>
            <button type="button" className="icon-btn lib-banner-close" onClick={closeBanner} aria-label="Dismiss">
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z" fill="currentColor" /></svg>
            </button>
          </div>
        )}
        {rows.length === 0 && (needle || filter !== "all") ? (
          <p className="lib-empty">
            {needle ? `No chats match "${q}".` : filter === "read" ? "Chats you read to the end show up here." : "You've read every chat."}
          </p>
        ) : (
          <ul className="chat-rows">
            {!needle && filter === "all" && <HistorianRow active={activeSlug === "historian"} />}
            {rows.map((e) => <ChatRow key={e.slug} e={e} active={e.slug === activeSlug} unread={unread(e)} />)}
          </ul>
        )}
        <p className="lib-lock">
          <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
          Every message links back to its original record
        </p>
      </main>
      {!wide && <HistorianFab label />}
    </div>
  );
}
