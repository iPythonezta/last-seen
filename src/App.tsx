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
  {
    title: "Only their own words",
    text: "Every message is quoted from the original record. Tap any message to see its source.",
    icon: "M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z",
  },
  {
    title: "Read at your pace",
    text: "Live, at the real speed. Catch up, an hour of history a minute. Or only the highlights.",
    icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5v5.4l4.2 2.5-.8 1.3L11 13V7z",
  },
  {
    title: "Context from the Narrator",
    text: "Who people are and what is happening. The Narrator is the only voice that is ours.",
    icon: "M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1zm7 3v2h2V7zm0 4v4h2v-4z",
  },
  {
    title: "Unsure? Ask Historian",
    text: "Dastan, our AI Historian, answers from the records and shows you where each fact comes from.",
    icon: "M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zM9 20h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z",
  },
];

function WebEmpty() {
  const progress = useProgress();
  const next = library.find((e) => unreadOf(e.slug, e.messageCount, progress) > 0) ?? library[0];
  const started = next ? Boolean(progress[next.slug]) : false;
  return (
    <div className="web-empty">
      <div className="welcome">
        <img className="welcome-logo" src="/favicon.svg" width="76" height="76" alt="" />
        <h1 className="welcome-title">WasApp</h1>
        <p className="welcome-tag">History, replayed as a group chat.</p>
        <p className="welcome-lede">
          Join a conversation that happened decades or centuries ago. Messages arrive when they were really sent, in
          the words of the people who were there.
        </p>
        <ul className="welcome-points">
          {POINTS.map((pt) => (
            <li key={pt.title}>
              <span className="welcome-point-icon">
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d={pt.icon} fill="currentColor" /></svg>
              </span>
              <strong>{pt.title}</strong>
              <span>{pt.text}</span>
            </li>
          ))}
        </ul>
        {next && (
          <button type="button" className="welcome-start" onClick={() => navigate(`/e/${next.slug}`)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M8 5.1v13.8L19 12z" fill="currentColor" /></svg>
            {started ? "Continue" : "Start with"} {next.title}
          </button>
        )}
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
