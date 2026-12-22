import { useRoute, navigate } from "./lib/router";
import { useWide } from "./lib/useWide";
import { library } from "./lib/events";
import { unreadOf, useProgress } from "./lib/progress";
import { Library } from "./screens/Library";
import { Chat } from "./screens/Chat";
import { Historian } from "./screens/Historian";
import { HISTORIAN } from "./lib/historian";
import { ThemeToggle } from "./components/ThemeToggle";
import { lazy, Suspense } from "react";

// The owner's dashboard: not linked anywhere, behind a login, and loaded only when opened.
const Admin = lazy(() => import("./screens/Admin").then((m) => ({ default: m.Admin })));

const REPO = "https://github.com/iPythonezta/wasapp";

function share() {
  const data = { title: "WasApp", text: "History, replayed as a group chat", url: location.origin };
  if (navigator.share) navigator.share(data).catch(() => {});
  else navigator.clipboard?.writeText(data.url).catch(() => {});
}

/** Three real lines from the stories, shown as the empty screen's picture. Each opens its chat from the start. */
const SAMPLES = ["titanic-1912", "alexander-porus", "pakistan-1947"];

const chatIcon = (
  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden>
    <path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.4 1.1 4.6 3 6.2L4 21l3.9-1.6c1.3.4 2.6.6 4.1.6 5.5 0 10-3.9 10-8.7S17.5 3 12 3z" fill="currentColor" />
  </svg>
);

function WebEmpty() {
  const progress = useProgress();
  const next = library.find((e) => unreadOf(e.slug, e.messageCount, progress) > 0) ?? library[0];
  const started = next ? Boolean(progress[next.slug]) : false;
  const samples = SAMPLES.flatMap((slug) => {
    const e = library.find((x) => x.slug === slug);
    return e?.preview ? [{ ...e, preview: e.preview }] : [];
  });
  return (
    <div className="web-empty">
      <div className="welcome">
        <p className="notice welcome-notice">
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
          Every message is quoted word for word from the original record. Nothing is made up.
        </p>
        {samples.map((e) => (
          <button key={e.slug} type="button" className="welcome-msg" onClick={() => navigate(`/e/${e.slug}`)} aria-label={`${e.preview.name ?? e.preview.from} in ${e.title}. Open this chat`}>
            <img src={e.preview.avatar ?? e.iconSrc} width="32" height="32" alt="" />
            <span className="welcome-bubble">
              <span className="welcome-from">{e.preview.name ?? e.preview.from}</span>
              <span className="welcome-text">{e.preview.text}</span>
              <span className="welcome-foot">
                <span className="welcome-chat">{chatIcon}{e.title}</span>
                <span className="welcome-open">Open chat</span>
              </span>
            </span>
          </button>
        ))}
      </div>
      {next && (
        <footer className="dock welcome-dock">
          <button type="button" className="dock-field welcome-next" onClick={() => navigate(`/e/${next.slug}`)}>
            {next.iconSrc && <img src={next.iconSrc} width="36" height="36" alt="" />}
            <span className="dock-mode">
              <strong>{started ? "Continue" : "Start with"} {next.title}</strong>
              <span>{next.dateLabel} · {next.memberCount} people · {next.messageCount} messages</span>
            </span>
          </button>
          <button type="button" className="dock-btn welcome-icon" onClick={share} aria-label="Share WasApp" title="Share WasApp">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M18 16a3 3 0 0 0-2.2 1l-7-4a3 3 0 0 0 0-2l7-4A3 3 0 1 0 15 5l-7 4a3 3 0 1 0 0 6l7 4a3 3 0 1 0 3-3z" fill="currentColor" /></svg>
          </button>
          <a className="dock-btn welcome-icon" href={REPO} target="_blank" rel="noreferrer" aria-label="Source code on GitHub" title="Source code">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z" fill="currentColor" /></svg>
          </a>
          <button type="button" className="dock-play" onClick={() => navigate(`/e/${next.slug}`)} aria-label={`${started ? "Continue" : "Start"} ${next.title}`}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          </button>
        </footer>
      )}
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
  if (route.name === "admin") {
    return (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    );
  }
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
