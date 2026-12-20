import { useRoute, navigate } from "./lib/router";
import { useWide } from "./lib/useWide";
import { library } from "./lib/events";
import { unreadOf, useProgress } from "./lib/progress";
import { Library } from "./screens/Library";
import { Chat } from "./screens/Chat";
import { Historian } from "./screens/Historian";
import { HISTORIAN } from "./lib/historian";
import { ThemeToggle } from "./components/ThemeToggle";

const REPO = "https://github.com/iPythonezta/wasapp";

function share() {
  const data = { title: "WasApp", text: "History, replayed as a group chat", url: location.origin };
  if (navigator.share) navigator.share(data).catch(() => {});
  else navigator.clipboard?.writeText(data.url).catch(() => {});
}

const POINTS = [
  { title: "Only their own words", text: "Every message is quoted from the original record. Tap one to see where it comes from." },
  { title: "At the pace it happened", text: "Live, at the real speed. Catch up, an hour of history a minute. Or only the highlights." },
  { title: "A narrator, clearly marked", text: "Who people are and what is going on. It is the only voice in the chat that is ours." },
  { title: "Ask the Historian", text: "Unsure about something? Dastan answers from the same records and shows his sources." },
];

function WebEmpty() {
  const progress = useProgress();
  const next = library.find((e) => unreadOf(e.slug, e.messageCount, progress) > 0) ?? library[0];
  const started = next ? Boolean(progress[next.slug]) : false;
  return (
    <div className="web-empty">
      <div className="welcome">
        <h1 className="welcome-title">History, replayed as a group chat.</h1>
        <p className="welcome-lede">
          Join a conversation that happened decades or centuries ago. Messages arrive when they were really sent, in
          the words of the people who were there.
        </p>

        {next && (
          <section className="welcome-card" aria-label={`${started ? "Continue" : "Start with"} ${next.title}`}>
            <header className="welcome-card-head">
              {next.iconSrc && <img src={next.iconSrc} width="44" height="44" alt="" />}
              <div>
                <span className="welcome-card-kicker">{started ? "Continue reading" : "Start here"}</span>
                <strong>{next.title}</strong>
                <span className="welcome-card-meta">
                  {next.dateLabel} · {next.memberCount} people · {next.messageCount} messages
                </span>
              </div>
            </header>
            {next.preview && (
              <figure className="welcome-bubble">
                <figcaption>{next.preview.from}</figcaption>
                <blockquote>{next.preview.text}</blockquote>
              </figure>
            )}
            <button type="button" className="welcome-start" onClick={() => navigate(`/e/${next.slug}`)}>
              {started ? "Continue" : "Open the chat"}
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </section>
        )}

        <dl className="welcome-points">
          {POINTS.map((pt) => (
            <div key={pt.title}>
              <dt>{pt.title}</dt>
              <dd>{pt.text}</dd>
            </div>
          ))}
        </dl>

        <div className="welcome-links">
          <button type="button" onClick={share}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M18 16a3 3 0 0 0-2.2 1l-7-4a3 3 0 0 0 0-2l7-4A3 3 0 1 0 15 5l-7 4a3 3 0 1 0 0 6l7 4a3 3 0 1 0 3-3z" fill="currentColor" /></svg>
            Share WasApp
          </button>
          <a href={REPO} target="_blank" rel="noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z" fill="currentColor" /></svg>
            Source code
          </a>
        </div>
      </div>
    </div>
  );
}

function Rail({ active }: { active: "chats" | "historian" }) {
  const progress = useProgress();
  const unread = library.filter((e) => unreadOf(e.slug, e.messageCount, progress) > 0).length;
  return (
    <nav className="rail" aria-label="App">
      <button type="button" className={`rail-btn${active === "chats" ? " is-on" : ""}`} onClick={() => navigate("/")} aria-label={`Chats, ${unread} unread`} title="Chats">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1zm3 5v2h10V9zm0 4v2h7v-2z" fill="currentColor" /></svg>
        {unread > 0 && <span className="rail-badge">{unread}</span>}
      </button>
      <button
        type="button"
        className={`rail-btn rail-historian${active === "historian" ? " is-on" : ""}`}
        onClick={() => navigate("/historian")}
        aria-label={`Ask ${HISTORIAN.role}`}
        title={`Ask ${HISTORIAN.role}`}
      >
        <img src={HISTORIAN.avatar} alt="" width={30} height={30} />
      </button>
      <span className="rail-gap" />
      <ThemeToggle />
      <a className="rail-btn" href={REPO} target="_blank" rel="noreferrer" aria-label="Source code on GitHub" title="Source code">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z" fill="currentColor" /></svg>
      </a>
      <img className="rail-logo" src="/favicon.svg" alt="WasApp" width="32" height="32" />
    </nav>
  );
}

export function App() {
  const route = useRoute();
  const wide = useWide();
  const slug = route.name === "event" ? route.slug : undefined;
  const historian = route.name === "historian" ? <Historian key={route.story ?? "all"} story={route.story} /> : null;

  if (!wide) return historian ?? (slug ? <Chat key={slug} slug={slug} /> : <Library />);

  return (
    <div className="web">
      <Rail active={route.name === "historian" ? "historian" : "chats"} />
      <aside className="web-side">
        <Library activeSlug={route.name === "historian" ? "historian" : slug} />
      </aside>
      <section className="web-main">{historian ?? (slug ? <Chat key={slug} slug={slug} /> : <WebEmpty />)}</section>
    </div>
  );
}
