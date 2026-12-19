import type { HistoryEvent } from "../engine/types";
import { Avatar } from "./Avatar";
import { PLAIN_WHY } from "../lib/plain";

/** Group info screen: who is in the chat, whose phone we're reading, and the sources. */
export function GroupInfo({
  event, colorOf, onClose, onProfile, plain, wallpaper, sound,
}: {
  event: HistoryEvent; colorOf: (id: string) => number; onClose: () => void; onProfile: (id: string) => void;
  /** Present when this chat has plain-English lines the reader can switch off. */
  plain?: { on: boolean; set: (on: boolean) => void };
  /** Present when this chat has its own wallpaper. The setting applies to every chat. */
  wallpaper?: { on: boolean; set: (on: boolean) => void };
  /** Message sounds. Absent in tragic chats, which stay silent. */
  sound?: { on: boolean; set: (on: boolean) => void };
}) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet group-info" role="dialog" aria-modal="true" aria-label="Group info" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden />
        <div className="gi-head">
          {event.icon && <img className="gi-icon" src={event.icon.src} alt={event.icon.alt} />}
          <h2>{event.title}</h2>
          <p>Group · {event.members.length} members · {event.dateLabel}</p>
        </div>
        <p className="gi-desc">{event.subtitle}</p>
        {event.povLabel && <p className="gi-pov">{event.povLabel}</p>}
        <h3 className="sheet-h">{event.members.length} members</h3>
        <ul className="gi-members">
          {event.viewer && (
            <li>
              <button type="button" className="gi-member" onClick={() => onProfile("__you")}>
              {event.viewer.avatar ? (
                <img className="avatar" src={event.viewer.avatar.src} alt="" width={42} height={42} />
              ) : (
                <span className="avatar avatar-initials c2" style={{ width: 42, height: 42 }} aria-hidden>You</span>
              )}
              <span>
                <strong>You <em className="gi-you">· reading as {event.viewer.name}</em></strong>
                <small>{event.viewer.detail}</small>
              </span>
              </button>
            </li>
          )}
          {event.members.map((m) => (
            <li key={m.id}>
              <button type="button" className="gi-member" onClick={() => onProfile(m.id)}>
                <Avatar member={m} colorIndex={colorOf(m.id)} size={42} />
                <span>
                  <strong>{m.name}{event.pov?.includes(m.id) && <em className="gi-you"> · shown as sent</em>}</strong>
                  <small>{m.role}</small>
                </span>
              </button>
            </li>
          ))}
          <li>
            <span className="avatar avatar-initials narrator-avatar" style={{ width: 42, height: 42 }} aria-hidden>N</span>
            <span>
              <strong>Narrator</strong>
              <small>Context written by the WasApp team. Never put in anyone's mouth.</small>
            </span>
          </li>
        </ul>
        {plain && (
          <>
            <h3 className="sheet-h">Plain English</h3>
            <p className="gi-rule">{PLAIN_WHY}</p>
            <label className="gi-toggle">
              <input type="checkbox" checked={plain.on} onChange={(e) => plain.set(e.target.checked)} />
              Show our plain-English wording
            </label>
          </>
        )}
        {wallpaper && (
          <>
            <h3 className="sheet-h">Chat wallpaper</h3>
            <p className="gi-rule">
              Each chat has its own background, made from a photo of the time{event.wallpaper?.alt ? `: ${event.wallpaper.alt}` : ""}.
            </p>
            <label className="gi-toggle">
              <input type="checkbox" checked={wallpaper.on} onChange={(e) => wallpaper.set(e.target.checked)} />
              Show chat wallpapers
            </label>
          </>
        )}
        {sound && (
          <>
            <h3 className="sheet-h">Sounds</h3>
            <label className="gi-toggle">
              <input type="checkbox" checked={sound.on} onChange={(e) => sound.set(e.target.checked)} />
              Play a soft sound for each new message
            </label>
          </>
        )}
        <h3 className="sheet-h">How this chat was made</h3>
        <p className="gi-rule">
          Every message from a real person is taken from the original record and links back to it. We may shorten a
          line (marked “…”) or fix an obvious scanning error, but we never add or change words. Times we had to
          estimate are marked with ~. Profile photos are period portraits, credited in each source.
        </p>
        <h3 className="sheet-h">Sources</h3>
        <ul className="gi-sources">
          {event.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
              <small>{s.ref}</small>
            </li>
          ))}
        </ul>
        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
