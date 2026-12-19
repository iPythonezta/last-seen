import type { Member } from "../engine/types";
import { Avatar } from "./Avatar";

/** A member's profile, like a messenger's contact info screen. */
export function ContactInfo({
  member, colorIndex, messageCount, sentByViewer, onClose,
}: { member: Member; colorIndex: number; messageCount: number; sentByViewer: boolean; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet contact" role="dialog" aria-modal="true" aria-label={`${member.name}, contact info`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden />
        <div className="contact-head">
          <Avatar member={member} colorIndex={colorIndex} size={148} />
          <h2>{member.name}</h2>
          {member.role && <p>{member.role}</p>}
          {sentByViewer && <span className="contact-tag">Shown as sent in this chat</span>}
        </div>

        {member.about && (
          <section className="contact-card">
            <h3 className="sheet-h">About</h3>
            <p className="contact-about">{member.about}</p>
            {member.facts && member.facts.length > 0 && (
              <dl className="contact-facts">
                {member.facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {member.aboutSource && (
              <p className="contact-note">
                Background written by Last Seen, not {member.name}'s own words. From{" "}
                <a href={member.aboutSource.url} target="_blank" rel="noreferrer">{member.aboutSource.title} ↗</a>
              </p>
            )}
          </section>
        )}

        <section className="contact-card contact-row">
          <span>Messages in this chat</span>
          <strong>{messageCount}</strong>
        </section>

        {member.avatar && (
          <section className="contact-card">
            <h3 className="sheet-h">Profile photo</h3>
            <p className="contact-note">
              {member.avatar.alt}. {member.avatar.credit} · {member.avatar.license} ·{" "}
              <a href={member.avatar.sourceUrl} target="_blank" rel="noreferrer">source ↗</a>
            </p>
          </section>
        )}

        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
