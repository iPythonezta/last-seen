import type { Member } from "../engine/types";
import { Avatar } from "./Avatar";

/** A member's profile, like a messenger's contact info screen. */
/** Set when this profile is the reader's own: who they are reading as in this chat. */
export interface YouInfo {
  name: string;
  detail: string;
  /** Members whose messages appear on the right as "sent" by the reader. */
  povMembers: Member[];
  onMember: (id: string) => void;
}

export function ContactInfo({
  member, colorIndex, messageCount, sentByViewer, you, onClose,
}: { member: Member; colorIndex: number; messageCount: number; sentByViewer: boolean; you?: YouInfo; onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet contact" role="dialog" aria-modal="true" aria-label={`${member.name}, contact info`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden />
        <div className="contact-head">
          <Avatar member={member} colorIndex={colorIndex} size={148} />
          <h2>{member.name}</h2>
          {member.role && <p>{member.role}</p>}
          {you ? <span className="contact-tag">You · your profile in this chat</span> : sentByViewer && <span className="contact-tag">Shown as sent in this chat</span>}
        </div>

        {you && (
          <section className="contact-card contact-you">
            <h3 className="sheet-h">Reading as {you.name}</h3>
            <p className="contact-about">
              In this chat you see history from the side of <strong>{you.name}</strong> ({you.detail}). Their messages
              appear on the right in green, with ticks, as if you had sent them. You can't change what they say: every
              word comes from the record.
            </p>
            {you.povMembers.length > 1 && (
              <>
                <p className="contact-note">Messages shown as yours come from:</p>
                <ul className="contact-pov">
                  {you.povMembers.map((m) => (
                    <li key={m.id}>
                      <button type="button" onClick={() => you.onMember(m.id)}>
                        {m.name}
                        {m.role && <small> · {m.role}</small>}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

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
          <span>{you ? "Messages you send in this chat" : "Messages in this chat"}</span>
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
