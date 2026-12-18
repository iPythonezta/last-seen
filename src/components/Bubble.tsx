import type { Clock, Member, Message } from "../engine/types";
import { formatTime } from "../engine/clocks";
import { VoiceNote } from "./VoiceNote";

interface Props {
  msg: Message;
  member?: Member;
  clock: Clock;
  /** First bubble in a run from the same sender: show the name. */
  showName: boolean;
  tragic: boolean;
  onOpenSource: (m: Message) => void;
}

export function Bubble({ msg, member, clock, showName, tragic, onOpenSource }: Props) {
  const time = formatTime(msg.t, clock, msg.approx);
  const colorIndex = member ? hash(member.id) % 6 : 0;

  if (msg.from === "narrator") {
    return (
      <button type="button" className="narrator" onClick={() => onOpenSource(msg)} aria-label={`Narrator: ${msg.text}`}>
        <span className="narrator-label">Narrator</span>
        <span className="narrator-text">{msg.text}</span>
      </button>
    );
  }

  if (msg.type === "join" || msg.type === "leave") {
    return <div className="system-line">{msg.text}</div>;
  }

  return (
    <div className={`row${showName ? " row-first" : ""}`}>
      <div className={`avatar c${colorIndex}`} aria-hidden={!showName} style={{ visibility: showName ? "visible" : "hidden" }}>
        {member?.initials ?? member?.name.slice(0, 2)}
      </div>
      <button type="button" className={`bubble${msg.highlight ? " is-highlight" : ""}`} onClick={() => onOpenSource(msg)}>
        {showName && (
          <span className={`sender c${colorIndex}`}>
            {member?.name}
            {member?.role && <span className="sender-role"> · {member.role}</span>}
          </span>
        )}
        {msg.type === "image" && msg.media && (
          <img className="bubble-img" src={msg.media.src} alt={msg.media.alt} loading="lazy" />
        )}
        {msg.type === "audio" && msg.media && <VoiceNote media={msg.media} />}
        {msg.text && <span className="bubble-text">{msg.text}</span>}
        <span className="meta">
          {time}
          <svg className="ticks" viewBox="0 0 18 12" aria-label="read">
            <path d="M1 6.5l3.2 3.2L11 2.8M7 9.7l.8.8L15 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
        {!tragic && msg.reactions?.length ? <span className="reactions">{msg.reactions.join(" ")}</span> : null}
      </button>
    </div>
  );
}

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function TypingBubble({ member }: { member?: Member }) {
  return (
    <div className="row row-first typing-row" aria-live="polite">
      <div className="avatar ghost" aria-hidden>{member?.initials}</div>
      <div className="bubble typing" aria-label={`${member?.name ?? "Someone"} is typing`}>
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
      </div>
    </div>
  );
}
