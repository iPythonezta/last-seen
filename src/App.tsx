import { useRoute, navigate } from "./lib/router";
import { useWide } from "./lib/useWide";
import { library } from "./lib/events";
import { unreadOf, useProgress } from "./lib/progress";
import { Library } from "./screens/Library";
import { Chat } from "./screens/Chat";
import { ThemeToggle } from "./components/ThemeToggle";

const REPO = "https://github.com/iPythonezta/last-seen";

function share() {
  const data = { title: "Last Seen", text: "History, replayed as a group chat", url: location.origin };
  if (navigator.share) navigator.share(data).catch(() => {});
  else navigator.clipboard?.writeText(data.url).catch(() => {});
}

function WebEmpty() {
  const progress = useProgress();
  const next = library.find((e) => unreadOf(e.slug, e.messageCount, progress) > 0) ?? library[0];
  return (
    <div className="web-empty">
      <div className="web-actions">
        {next && (
          <button type="button" className="web-action" onClick={() => navigate(`/e/${next.slug}`)}>
            <span className="web-action-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M8 5.1v13.8L19 12z" fill="currentColor" /></svg>
            </span>
            {next && progress[next.slug] ? "Continue reading" : "Start reading"}
          </button>
        )}
        <button type="button" className="web-action" onClick={share}>
          <span className="web-action-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M18 16a3 3 0 0 0-2.2 1l-7-4a3 3 0 0 0 0-2l7-4A3 3 0 1 0 15 5l-7 4a3 3 0 1 0 0 6l7 4a3 3 0 1 0 3-3z" fill="currentColor" /></svg>
          </span>
          Share
        </button>
        <a className="web-action" href={REPO} target="_blank" rel="noreferrer">
          <span className="web-action-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z" fill="currentColor" /></svg>
          </span>
          Source code
        </a>
      </div>
      <p className="web-empty-lock">
        <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
        Every message comes from the original record
      </p>
    </div>
  );
}

function Rail() {
  const progress = useProgress();
  const unread = library.filter((e) => unreadOf(e.slug, e.messageCount, progress) > 0).length;
  return (
    <nav className="rail" aria-label="App">
      <button type="button" className="rail-btn is-on" onClick={() => navigate("/")} aria-label={`Chats, ${unread} unread`} title="Chats">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1zm3 5v2h10V9zm0 4v2h7v-2z" fill="currentColor" /></svg>
        {unread > 0 && <span className="rail-badge">{unread}</span>}
      </button>
      <span className="rail-gap" />
      <ThemeToggle />
      <a className="rail-btn" href={REPO} target="_blank" rel="noreferrer" aria-label="Source code on GitHub" title="Source code">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z" fill="currentColor" /></svg>
      </a>
      <img className="rail-logo" src="/favicon.svg" alt="Last Seen" width="32" height="32" />
    </nav>
  );
}

export function App() {
  const route = useRoute();
  const wide = useWide();
  const slug = route.name === "event" ? route.slug : undefined;

  if (!wide) return slug ? <Chat key={slug} slug={slug} /> : <Library />;

  return (
    <div className="web">
      <Rail />
      <aside className="web-side">
        <Library activeSlug={slug} />
      </aside>
      <section className="web-main">{slug ? <Chat key={slug} slug={slug} /> : <WebEmpty />}</section>
    </div>
  );
}
