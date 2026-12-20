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

/** Three real lines from the stories, shown as the empty screen's picture. Each opens its chat. */
const SAMPLES = ["titanic-1912", "alexander-porus", "pakistan-1947"];

function WebEmpty() {
  const progress = useProgress();
  const next = library.find((e) => unreadOf(e.slug, e.messageCount, progress) > 0) ?? library[0];
  const started = next ? Boolean(progress[next.slug]) : false;
  const samples = SAMPLES.map((slug) => library.find((e) => e.slug === slug)).filter((e) => e?.preview);
  return (
    <div className="web-empty">
      <div className="welcome">
        <div className="welcome-art">
          {samples.map((e) => (
            <button key={e!.slug} type="button" className="welcome-msg" onClick={() => navigate(`/e/${e!.slug}`)} aria-label={`Open ${e!.title}`}>
              {e!.iconSrc && <img src={e!.iconSrc} width="28" height="28" alt="" />}
              <span className="welcome-msg-bubble">
                <span className="welcome-msg-from">{e!.preview!.from}</span>
                <span className="welcome-msg-text">{e!.preview!.text}</span>
                <span className="welcome-msg-meta">{e!.dateLabel}</span>
              </span>
            </button>
          ))}
        </div>
        <h1 className="welcome-title">WasApp</h1>
        <p className="welcome-lede">
          Group chats from history, in the words of the people who were there. Pick a chat to start reading.
        </p>
        {next && (
          <button type="button" className="welcome-start" onClick={() => navigate(`/e/${next.slug}`)}>
            {started ? "Continue" : "Start with"} {next.title}
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </div>
      <footer className="welcome-links">
        <button type="button" onClick={share}>Share WasApp</button>
        <span aria-hidden>·</span>
        <a href={REPO} target="_blank" rel="noreferrer">Source code</a>
      </footer>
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
