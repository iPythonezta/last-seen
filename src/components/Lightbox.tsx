import { useEffect } from "react";
import type { Clock, Member, Message } from "../engine/types";
import { formatDate, formatTime } from "../engine/clocks";

interface Props {
  msg: Message;
  member?: Member;
  clock: Clock;
  onClose: () => void;
  onInfo: () => void;
}

/** Full-screen photo viewer, like tapping a photo in a chat. */
export function Lightbox({ msg, member, clock, onClose, onInfo }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!msg.media) return null;
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo">
      <header className="lightbox-head">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close photo">
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="lightbox-title">
          <strong>{member?.name ?? "Narrator"}</strong>
          <span>{formatDate(msg.t, clock)}, {formatTime(msg.t, clock, msg.approx)}</span>
        </div>
        <button type="button" className="icon-btn" onClick={onInfo} aria-label="Photo source">
          <svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 11v6M12 7.5v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
      </header>
      <div className="lightbox-body" onClick={onClose}>
        <img src={msg.media.src} alt={msg.media.alt} onClick={(e) => e.stopPropagation()} />
      </div>
      <footer className="lightbox-foot">
        {msg.media.caption && <p>{msg.media.caption}</p>}
        {msg.from === "narrator" && msg.text && <p className="lightbox-narr">{msg.text}</p>}
        <p className="lightbox-credit">{msg.media.credit} · {msg.media.license}</p>
      </footer>
    </div>
  );
}
