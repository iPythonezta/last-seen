import { library } from "../lib/events";
import { navigate } from "../lib/router";
import { useState } from "react";
import type { EventSummary } from "../engine/types";
import { ThemeToggle } from "../components/ThemeToggle";

function ChatRow({ e, active }: { e: EventSummary; active: boolean }) {
  return (
    <li>
      <a
        className={`chat-row${active ? " is-active" : ""}`}
        aria-current={active ? "page" : undefined}
        href={`/e/${e.slug}`}
        onClick={(ev) => {
          ev.preventDefault();
          navigate(`/e/${e.slug}`);
        }}
      >
        {e.iconSrc ? <img className="row-icon" src={e.iconSrc} alt="" /> : <span className="row-icon" aria-hidden />}
        <span className="row-main">
          <span className="row-top">
            <strong className="row-title">{e.title}</strong>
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
            <span className="row-badge" aria-label={`${e.messageCount} messages`}>{e.messageCount}</span>
          </span>
        </span>
      </a>
    </li>
  );
}

export function Library({ activeSlug }: { activeSlug?: string }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const rows = needle
    ? library.filter((e) => `${e.title} ${e.subtitle} ${e.dateLabel}`.toLowerCase().includes(needle))
    : library;
  return (
    <div className="library">
      <header className="lib-bar">
        <div className="lib-brand">
          <h1>Last Seen</h1>
          <p>History, replayed as a group chat</p>
        </div>
        <ThemeToggle />
      </header>
      <div className="lib-search">
        <label className="search-field">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M10.5 4a6.5 6.5 0 0 1 5.2 10.4l4.4 4.4-1.4 1.4-4.4-4.4A6.5 6.5 0 1 1 10.5 4zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" fill="currentColor" /></svg>
          <input type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Search chats" aria-label="Search chats" />
        </label>
      </div>
      <main className="lib-main">
        <div className="lib-intro">
          <p>
            Join a group chat that happened decades ago. Messages arrive when they were really sent, in the words of
            the people who were there. You can read along, but you can't change what happens.
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="lib-empty">{library.length ? `No chats match "${q}".` : "No chats yet."}</p>
        ) : (
          <ul className="chat-rows">{rows.map((e) => <ChatRow key={e.slug} e={e} active={e.slug === activeSlug} />)}</ul>
        )}
        <p className="lib-lock">
          <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
          We never invent words for real people. Every message comes from a transcript, log, letter or diary and links
          back to it. Context comes only from the Narrator. Estimated times are marked with ~.
        </p>
      </main>
    </div>
  );
}
