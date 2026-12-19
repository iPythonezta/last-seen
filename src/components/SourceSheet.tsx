import { useEffect } from "react";
import type { Clock, Member, Message } from "../engine/types";
import { formatDate, formatTime } from "../engine/clocks";

interface Props {
  msg: Message;
  member?: Member;
  clocks: Clock[];
  onClose: () => void;
}

export function SourceSheet({ msg, member, clocks, onClose }: Props) {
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
            Narrator lines are context written by the Last Seen team, not words from the record.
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
        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
