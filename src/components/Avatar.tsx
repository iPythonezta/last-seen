import type { Member } from "../engine/types";

export function Avatar({ member, colorIndex, size = 32 }: { member?: Member; colorIndex: number; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (member?.avatar) {
    return <img className="avatar" style={style} src={member.avatar.src} alt="" loading="lazy" />;
  }
  return (
    <span className={`avatar avatar-initials c${colorIndex}`} style={style} aria-hidden>
      {member?.initials ?? member?.name.slice(0, 2) ?? "?"}
    </span>
  );
}
