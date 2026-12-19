import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { library } from "../lib/events";
import { navigate } from "../lib/router";
import { formatDate } from "../engine/clocks";
import {
  HISTORIAN,
  ask,
  clearConversation,
  refreshQuota,
  setStory,
  starters,
  takeForward,
  useHistorian,
  type Quote,
  type Turn,
} from "../lib/historian";
import { ThemeToggle } from "../components/ThemeToggle";

const titleOf = (slug?: string) => library.find((e) => e.slug === slug)?.title;

function QuoteCard({ q, compact }: { q: Quote; compact?: boolean }) {
  return (
    <button
      type="button"
      className={`hq${compact ? " hq-compact" : ""}`}
      onClick={() => navigate(`/e/${q.slug}?m=${encodeURIComponent(q.id)}`)}
      aria-label={`${q.name}, in ${q.story}. Open this message in the chat`}
    >
      <span className="hq-head">
        {q.avatar ? <img src={q.avatar} alt="" width={20} height={20} /> : <span className="hq-dot" aria-hidden />}
        <strong>{q.name}</strong>
        <span className="hq-when">{q.approx ? "~" : ""}{formatDate(q.t)}</span>
      </span>
      <span className="hq-text">{q.text}</span>
      <span className="hq-foot">
        <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden><path d="M12 2a5 5 0 0 0-5 5v3H6v12h12V10h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z" fill="currentColor" /></svg>
        {q.from === "narrator" ? "Narrator's context" : q.source?.title ?? "Original record"}
        <span className="hq-open">Open in {q.story} →</span>
      </span>
    </button>
  );
}

function PlusCard() {
  return (
    <div className="h-plus">
      <p className="h-plus-title">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill="currentColor" /></svg>
        WasApp Plus <span className="h-soon">Coming soon</span>
      </p>
      <ul>
        <li>Unlimited questions to {HISTORIAN.name}</li>
        <li>Guided tours, like “How Pakistan was made, 1906 → 1947”</li>
        <li>Class packs for teachers</li>
      </ul>
    </div>
  );
}

function HistorianTurn({ t, onFollow }: { t: Extract<Turn, { role: "historian" }>; onFollow: (q: string) => void }) {
  return (
    <div className="row row-in h-row">
      <div className={`bubble bubble-in h-bubble h-${t.kind ?? "answer"}`}>
        <span className="sender h-sender">{HISTORIAN.name}</span>
        {t.text.split(/\n{2,}/).map((p, i) => <p key={i} className="h-p">{p}</p>)}
        {t.quotes.length > 0 && (
          <div className="h-quotes">
            {t.kind === "answer" && <p className="h-label">From the records</p>}
            {t.quotes.map((q) => <QuoteCard key={`${q.slug}${q.id}`} q={q} />)}
          </div>
        )}
        {t.kind === "limit" && <PlusCard />}
      </div>
      {t.followups.length > 0 && (
        <div className="h-chips">
          {t.followups.map((f) => <button key={f} type="button" className="h-chip" onClick={() => onFollow(f)}>{f}</button>)}
        </div>
      )}
    </div>
  );
}

export function Historian({ story }: { story?: string }) {
  const h = useHistorian();
  const [text, setText] = useState("");
  const [attach, setAttach] = useState<Quote | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (story) setStory(story);
    const fwd = takeForward();
    if (fwd) {
      setStory(fwd.slug);
      setAttach(fwd);
      inputRef.current?.focus();
    }
    refreshQuota();
  }, [story]);

  useLayoutEffect(() => {
    const l = listRef.current;
    if (l) l.scrollTop = l.scrollHeight;
  }, [h.turns.length, h.pending]);

  const send = (q: string) => {
    if (h.pending) return;
    ask(q, { forward: attach ?? undefined });
    setText("");
    setAttach(null);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim() || attach) send(text);
  };

  const scopeTitle = titleOf(h.slug);
  const out = h.quota?.remaining === 0;
  const back = () => navigate(story ? `/e/${story}` : "/");

  return (
    <div className="chat historian">
      <header className="chat-head">
        <button type="button" className="icon-btn chat-back" onClick={back} aria-label="Back">
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" fill="currentColor" /></svg>
        </button>
        <div className="chat-id h-id">
          <img className="chat-icon" src={HISTORIAN.avatar} alt="" />
          <span className="chat-title">
            <strong>{HISTORIAN.name} · {HISTORIAN.role}</strong>
            <span className="chat-status">{h.pending ? "looking through the records…" : "AI · answers only from the records"}</span>
          </span>
        </div>
        <div className="head-actions">
          {h.turns.length > 0 && (
            <button type="button" className="icon-btn" onClick={clearConversation} aria-label="Start a new conversation" title="New conversation">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1zm7 3v3H8v2h3v3h2v-3h3v-2h-3V7z" fill="currentColor" /></svg>
            </button>
          )}
          <ThemeToggle />
        </div>
      </header>

      <div className="pinned h-scope">
        <label>
          <span>Talking about</span>
          <select value={h.slug ?? ""} onChange={(e) => setStory(e.target.value || undefined)} aria-label="Which story to ask about">
            <option value="">All stories</option>
            {library.map((e) => <option key={e.slug} value={e.slug}>{e.title}</option>)}
          </select>
        </label>
      </div>

      <div className="chat-body">
        <div className="chat-list h-list" ref={listRef}>
          <div className="row row-in h-row">
            <div className="bubble bubble-in h-bubble h-intro">
              <span className="sender h-sender">{HISTORIAN.name}</span>
              <p className="h-p">
                Hello! I'm {HISTORIAN.name}, WasApp's Historian. Unsure about something in a chat, or want more detail? Ask me.
              </p>
              <p className="h-p">
                I answer only from the records in these chats and show you exactly where each fact comes from. If the
                records are silent, I'll say so. I never make up words for real people.
              </p>
            </div>
            {h.turns.length === 0 && (
              <div className="h-chips">
                {starters(h.slug).map((s) => <button key={s} type="button" className="h-chip" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}
          </div>

          {h.turns.map((t) =>
            t.role === "user" ? (
              <div key={t.id} className="row row-out h-row">
                <div className="bubble bubble-out h-bubble">
                  {t.forward && (
                    <>
                      <span className="h-fwd">
                        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path d="M14 5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z" fill="currentColor" /></svg>
                        Forwarded from {t.forward.story}
                      </span>
                      <QuoteCard q={t.forward} compact />
                    </>
                  )}
                  {t.text && <p className="h-p">{t.text}</p>}
                </div>
              </div>
            ) : (
              <HistorianTurn key={t.id} t={t} onFollow={send} />
            ),
          )}

          {h.pending && (
            <div className="row row-in h-row">
              <div className="bubble bubble-in typing" aria-label={`${HISTORIAN.name} is typing`}>
                <span className="dot" /><span className="dot" /><span className="dot" />
              </div>
            </div>
          )}
        </div>
      </div>

      <form className="h-compose" onSubmit={submit}>
        {attach && (
          <div className="h-attach">
            <QuoteCard q={attach} compact />
            <button type="button" className="icon-btn" onClick={() => setAttach(null)} aria-label="Remove forwarded message">
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z" fill="currentColor" /></svg>
            </button>
          </div>
        )}
        <div className="h-compose-row">
          <textarea
            ref={inputRef}
            className="h-input"
            rows={1}
            maxLength={400}
            value={text}
            disabled={out}
            placeholder={out ? "No questions left today" : attach ? "Ask about this message (optional)" : scopeTitle ? `Ask about ${scopeTitle}…` : "Ask about history…"}
            aria-label={`Message ${HISTORIAN.name}`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (text.trim() || attach) send(text);
              }
            }}
          />
          <button type="submit" className="dock-play h-send" disabled={h.pending || out || (!text.trim() && !attach)} aria-label="Send">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M3 20.5 21 12 3 3.5v6.6l12.9 1.9L3 13.9z" fill="currentColor" /></svg>
          </button>
        </div>
        {h.quota && (
          <p className="h-quota" aria-live="polite">
            {h.quota.remaining} of {h.quota.limit} free questions left today
          </p>
        )}
      </form>
    </div>
  );
}

/** The round button that opens the Historian, like Meta AI in WhatsApp. */
export function HistorianFab({ story, label, raised }: { story?: string; label?: boolean; raised?: boolean }) {
  return (
    <button
      type="button"
      className={`h-fab${raised ? " h-fab-raised" : ""}`}
      onClick={() => navigate(story ? `/historian?story=${story}` : "/historian")}
      aria-label={`Ask ${HISTORIAN.role}`}
      title={`Ask ${HISTORIAN.role}`}
    >
      {label && <span className="h-fab-label">Ask Historian</span>}
      <img src={HISTORIAN.avatar} alt="" width={56} height={56} />
    </button>
  );
}
