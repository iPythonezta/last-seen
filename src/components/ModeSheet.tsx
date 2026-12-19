import type { Mode } from "../engine/timeline";

const MODES: { id: Mode; label: string; hint: string; icon: string; color: string }[] = [
  { id: "live", label: "Live", hint: "Original pace, second by second", icon: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z", color: "#e5484d" },
  { id: "catchup", label: "Catch up", hint: "1 minute of reading = 1 hour of history", icon: "M4 6l8 6-8 6zM12 6l8 6-8 6z", color: "#1fa855" },
  { id: "highlights", label: "Highlights", hint: "Only the key moments", icon: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z", color: "#f5a524" },
];

export const modeLabel = (m: Mode) => MODES.find((x) => x.id === m)!.label;

/** Pop-up menu above the dock, like a chat app's attachment menu. */
export function ModeSheet({ mode, onPick, onShowAll, onClose }: {
  mode: Mode;
  onPick: (m: Mode) => void;
  /** Present until the chat is finished: reveal every message at once. */
  onShowAll?: () => void;
  onClose: () => void;
}) {
  return (
    <div className="mode-backdrop" onClick={onClose}>
      <div className="mode-sheet" role="dialog" aria-label="Playback mode" onClick={(e) => e.stopPropagation()}>
        {MODES.map((m) => (
          <button key={m.id} type="button" className={`mode-opt${m.id === mode ? " on" : ""}`} onClick={() => onPick(m.id)} aria-pressed={m.id === mode}>
            <span className="mode-icon" style={{ background: m.color }}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d={m.icon} fill="#fff" /></svg>
            </span>
            <span className="mode-text">
              <strong>{m.label}</strong>
              <small>{m.hint}</small>
            </span>
          </button>
        ))}
        {onShowAll && (
          <button type="button" className="mode-opt mode-opt-all" onClick={onShowAll}>
            <span className="mode-icon" style={{ background: "#7c6cf2" }}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M5 5.5v13l9-6.5zM17 5.5h2.5v13H17z" fill="#fff" /></svg>
            </span>
            <span className="mode-text">
              <strong>Show all</strong>
              <small>Every message at once, to the end</small>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
