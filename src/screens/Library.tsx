import { library } from "../lib/events";
import { navigate } from "../lib/router";
import type { EventSummary } from "../engine/types";

function ChatRow({ e }: { e: EventSummary }) {
  return (
    <li>
      <a
        className="chat-row"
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

export function Library() {
  return (
    <div className="library">
      <header className="lib-bar">
        <h1>Last Seen</h1>
        <p>History, replayed as a group chat</p>
      </header>
      <main className="lib-main">
        <div className="lib-intro">
          <p>
            Join a group chat that happened decades ago. Messages arrive when they were really sent, in the words of
            the people who were there. You can read along, but you can't change what happens.
          </p>
        </div>
        {library.length === 0 ? (
          <p className="lib-empty">No chats yet.</p>
        ) : (
          <ul className="chat-rows">{library.map((e) => <ChatRow key={e.slug} e={e} />)}</ul>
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
