import { useRoute } from "./lib/router";
import { useWide } from "./lib/useWide";
import { Library } from "./screens/Library";
import { Chat } from "./screens/Chat";

export function App() {
  const route = useRoute();
  const wide = useWide();
  const slug = route.name === "event" ? route.slug : undefined;

  if (!wide) return slug ? <Chat key={slug} slug={slug} /> : <Library />;

  return (
    <div className="web">
      <aside className="web-side">
        <Library activeSlug={slug} />
      </aside>
      <section className="web-main">
        {slug ? (
          <Chat key={slug} slug={slug} />
        ) : (
          <div className="web-empty">
            <img src="/favicon.svg" alt="" width="88" height="88" />
            <h2>Last Seen</h2>
            <p>Pick a chat on the left to join it. Messages arrive at the moment they were really sent, in the words of the people who were there.</p>
            <p className="web-empty-lock">
              <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
              Every message links back to its original record.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
