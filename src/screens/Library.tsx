import { library } from "../lib/events";
import { navigate } from "../lib/router";
import type { EventSummary } from "../engine/types";

function span(min: number) {
  if (min < 90) return `${min} minutes of history`;
  if (min < 60 * 48) return `${Math.round(min / 60)} hours of history`;
  if (min < 60 * 24 * 60) return `${Math.round(min / 1440)} days of history`;
  return `${Math.round(min / 525_600)} years of history`;
}

function Card({ e }: { e: EventSummary }) {
  return (
    <li>
      <a
        className={`card tone-${e.tone}`}
        href={`/e/${e.slug}`}
        onClick={(ev) => {
          ev.preventDefault();
          navigate(`/e/${e.slug}`);
        }}
      >
        <span className="card-date">{e.dateLabel}</span>
        <span className="card-title">{e.title}</span>
        <span className="card-sub">{e.subtitle}</span>
        <span className="card-meta">
          {e.memberCount} members · {e.messageCount} messages · {span(e.historySpanMinutes)}
        </span>
      </a>
    </li>
  );
}

export function Library() {
  return (
    <main className="library">
      <header className="lib-head">
        <p className="lib-kicker">Last Seen</p>
        <h1>History, replayed as a group chat.</h1>
        <p className="lib-lede">
          Join a conversation that happened decades ago. Messages arrive when they were really sent, in the
          words of the people who were there. You can't change what happens. Tap any message to see where it came from.
        </p>
      </header>
      {library.length === 0 ? (
        <p className="lib-empty">No stories yet.</p>
      ) : (
        <ul className="cards">{library.map((e) => <Card key={e.slug} e={e} />)}</ul>
      )}
      <footer className="lib-foot">
        <p>
          <strong>Our rule:</strong> we never invent words for real people. Everything a person says comes from a
          transcript, log, letter or diary, and links back to it. Context comes only from the Narrator, who is clearly
          labelled. Times we had to estimate are marked with ~.
        </p>
      </footer>
    </main>
  );
}
