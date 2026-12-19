import { useEffect } from "react";
import type { Clock, Member, Message } from "../engine/types";
import { formatDate, formatTime } from "../engine/clocks";

interface Props {
  msg: Message;
  member?: Member;
  clocks: Clock[];
  onClose: () => void;
  /** Share just this message (image, with text and link). */
  onShare?: () => void;
  /** Start choosing several messages to share, beginning with this one. */
  onSelect?: () => void;
  /** Forward this message to the Historian. */
  onAsk?: () => void;
}

export function SourceSheet({ msg, member, clocks, onClose, onShare, onSelect, onAsk }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isNarrator = msg.from === "narrator";
  const recorded = msg.original ?? msg.text;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Message source" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden />
        <p className="sheet-kicker">{isNarrator ? "Narrator" : member?.name}</p>
        <p className="sheet-when">
          {formatDate(msg.t, clocks[0])}
          {clocks.map((c) => (
            <span key={c.id} className="sheet-clock">
              {c.label}: <strong>{formatTime(msg.t, c, msg.approx, true)}</strong>
            </span>
          ))}
          {msg.approx && <span className="sheet-note">~ Time is approximate (reconstructed from the record).</span>}
        </p>

        {isNarrator ? (
          <p className="sheet-body">
            Narrator lines are context written by the WasApp team, not words from the record.
            {msg.source && <> Based on: <a href={msg.source.url} target="_blank" rel="noreferrer">{msg.source.title}</a>.</>}
          </p>
        ) : (
          <>
            <h3 className="sheet-h">As recorded</h3>
            <blockquote className="sheet-quote">{recorded}</blockquote>
            {msg.original && <p className="sheet-note">The chat shows a shortened version. Cuts are marked “…”; no words were added.</p>}
            {msg.plain && (
              <p className="sheet-note">
                The “In plain English” line under this message is our modern rewording, to help with old or translated
                language. Only the words above are from the record.
              </p>
            )}
            {msg.fixes?.length ? (
              <p className="sheet-note">
                Scan errors corrected: {msg.fixes.map(([a, b]) => `“${a}” → “${b}”`).join(", ")}
              </p>
            ) : null}
            {msg.media && (
              <p className="sheet-note">
                {msg.type === "audio" ? "Recording" : "Image"}: {msg.media.credit} · {msg.media.license} ·{" "}
                <a href={msg.media.sourceUrl} target="_blank" rel="noreferrer">original</a>
              </p>
            )}
            {msg.source && (
              <>
                <h3 className="sheet-h">Source</h3>
                <p className="sheet-body">
                  {msg.source.title}
                  <br />
                  <span className="sheet-ref">{msg.source.ref}</span>
                </p>
                <a className="sheet-link" href={msg.source.url} target="_blank" rel="noreferrer">
                  Open the source ↗
                </a>
              </>
            )}
          </>
        )}
        {onAsk && (
          <button type="button" className="h-ask-sheet" onClick={onAsk}>
            <img src="/historian.svg" alt="" width={36} height={36} />
            <span>
              <strong>Ask Historian about this</strong>
              <small>Unsure about something, or want more detail? Dastan answers from the records.</small>
            </span>
          </button>
        )}
        {(onShare || onSelect) && (
          <div className="sheet-share">
            {onShare && (
              <button type="button" onClick={onShare}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z" fill="currentColor" /></svg>
                Share this message
              </button>
            )}
            {onSelect && (
              <button type="button" onClick={onSelect}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M4 6h10M4 12h10M4 18h7M16 16l2.5 2.5L23 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Select more to share
              </button>
            )}
          </div>
        )}
        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
