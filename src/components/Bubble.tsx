import type { Clock, Member, Message } from "../engine/types";
import { formatTime } from "../engine/clocks";
import { Avatar } from "./Avatar";
import { VoiceNote } from "./VoiceNote";

interface Props {
  msg: Message;
  member?: Member;
  colorIndex: number;
  clock: Clock;
  /** Sent from the phone we're reading (right side, with ticks). */
  mine: boolean;
  /** First in a run from the same sender: tail, name and avatar. */
  first: boolean;
  /** For sent messages: someone else has replied since (blue ticks). */
  read: boolean;
  /** Show our plain-English rewording under the quote (reader preference). */
  showPlain: boolean;
  onOpen: (m: Message) => void;
  onImage: (m: Message) => void;
  /** Open the sender's profile. */
  onProfile?: (memberId: string) => void;
  /** Share this message (the hover button). Left out while the reader is selecting. */
  onForward?: (m: Message) => void;
}

/** A share arrow that appears beside a message on hover, without moving the layout. */
function Forward({ msg, onForward }: { msg: Message; onForward?: (m: Message) => void }) {
  if (!onForward) return null;
  return (
    <span className="fwd-slot">
      <button
        type="button"
        className="fwd-btn"
        onClick={(e) => { e.stopPropagation(); onForward(msg); }}
        aria-label="Share this message"
        title="Share"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M14 5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z" fill="currentColor" /></svg>
      </button>
    </span>
  );
}

function Ticks({ read }: { read: boolean }) {
  return (
    <svg className={`ticks${read ? " is-read" : ""}`} viewBox="0 0 16 11" aria-label={read ? "Read" : "Delivered"}>
      <path d="M11.1 1.1 4.6 7.6 1.9 4.9 1 5.8l3.6 3.6 7.4-7.4z M15 1.1 8.5 7.6l-.9-.9-.9.9 1.8 1.8 7.4-7.4z" fill="currentColor" />
    </svg>
  );
}

function Meta({ msg, clock, mine, read, overlay = false }: { msg: Message; clock: Clock; mine: boolean; read: boolean; overlay?: boolean }) {
  return (
    <span className={`meta${overlay ? " meta-overlay" : ""}`}>
      {formatTime(msg.t, clock, msg.approx)}
      {mine && <Ticks read={read} />}
    </span>
  );
}

export function Bubble({ msg, member, colorIndex, clock, mine, first, read, showPlain, onOpen, onImage, onProfile, onForward }: Props) {
  const plain = showPlain ? msg.plain : undefined;
  if (msg.type === "note") {
    // A log line describing what happened, in the record's own words.
    return (
      <div className="system-row">
        <button type="button" className="system-pill note-pill" onClick={() => onOpen(msg)}>
          {member && <span className="note-from">{member.name} log</span>}
          {msg.text}
        </button>
      </div>
    );
  }

  if (msg.type === "join" || msg.type === "leave") {
    return (
      <div className="system-row">
        <button type="button" className="system-pill" onClick={() => onOpen(msg)}>{msg.text}</button>
      </div>
    );
  }

  if (msg.from === "narrator") {
    return (
      <div className="system-row">
        <button type="button" className="narrator" onClick={() => (msg.type === "image" ? onImage(msg) : onOpen(msg))}>
          <span className="narrator-label">Narrator</span>
          {msg.type === "image" && msg.media && (
            <img className="narrator-img" src={msg.media.src} alt={msg.media.alt} loading="lazy" />
          )}
          <span className="narrator-text">{msg.text}</span>
        </button>
        <Forward msg={msg} onForward={onForward} />
      </div>
    );
  }

  const side = mine ? "out" : "in";
  const nameColor = `c${colorIndex}`;
  const isImage = msg.type === "image" && msg.media;
  const isAudio = msg.type === "audio" && msg.media;

  return (
    <div className={`row row-${side}${first ? " row-first" : ""}`}>
      {mine && <Forward msg={msg} onForward={onForward} />}
      {!mine && (
        <div className="row-avatar">
          {first && (
            <button type="button" className="avatar-btn" onClick={() => onProfile?.(msg.from)} aria-label={`${member?.name ?? "Sender"}, view profile`}>
              <Avatar member={member} colorIndex={colorIndex} />
            </button>
          )}
        </div>
      )}
      <div
        role="button"
        tabIndex={0}
        className={`bubble bubble-${side}${first ? " has-tail" : ""}${isImage ? " bubble-image" : ""}${isAudio ? " bubble-audio" : ""}`}
        onClick={() => (isImage ? onImage(msg) : onOpen(msg))}
        onKeyDown={(e) => e.key === "Enter" && (isImage ? onImage(msg) : onOpen(msg))}
        aria-label={`${member?.name ?? ""}: ${msg.text ?? msg.media?.alt ?? ""}.${plain ? ` In plain English: ${plain}.` : ""} Tap for source.`}
      >
        {first && !mine && (
          <span className={`sender ${nameColor}`}>
            <span
              className="sender-name"
              role="link"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onProfile?.(msg.from); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); onProfile?.(msg.from); } }}
            >
              {member?.name}
            </span>
            {member?.role && <span className="sender-role">{member.role}</span>}
          </span>
        )}
        {isImage && (
          <span className="img-wrap">
            <img src={msg.media!.src} alt={msg.media!.alt} loading="lazy" />
            {!msg.text && <Meta msg={msg} clock={clock} mine={mine} read={read} overlay />}
          </span>
        )}
        {isAudio && <VoiceNote media={msg.media!} member={member} colorIndex={colorIndex} />}
        {msg.text && (
          <span className={`text${isAudio ? " transcript" : ""}`}>
            {isAudio && <span className="transcript-label">Transcript · </span>}
            {msg.text}
            {!plain && <span className="meta-spacer" aria-hidden />}
          </span>
        )}
        {plain && (
          <span className="plain">
            <span className="plain-label">In plain English (our words)</span>
            {plain}
            <span className="meta-spacer" aria-hidden />
          </span>
        )}
        {(msg.text || !isImage) && <Meta msg={msg} clock={clock} mine={mine} read={read} />}
      </div>
      {!mine && <Forward msg={msg} onForward={onForward} />}
    </div>
  );
}

export function TypingBubble({ member, colorIndex, mine, recording }: { member?: Member; colorIndex: number; mine: boolean; recording: boolean }) {
  const side = mine ? "out" : "in";
  return (
    <div className={`row row-${side} row-first typing-row`} aria-live="polite">
      {!mine && <div className="row-avatar"><Avatar member={member} colorIndex={colorIndex} /></div>}
      <div className={`bubble bubble-${side} has-tail typing`} aria-label={`${member?.name ?? "Someone"} is ${recording ? "recording audio" : "typing"}`}>
        {recording ? (
          <span className="recording">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1a7 7 0 0 0 6-6.9z" fill="currentColor" /></svg>
            recording…
          </span>
        ) : (
          <>
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
          </>
        )}
      </div>
    </div>
  );
}
