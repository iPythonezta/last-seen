import { useRef, useState } from "react";
import type { Media } from "../engine/types";

const BARS = [3, 6, 9, 5, 11, 7, 4, 8, 12, 6, 9, 5, 7, 10, 4, 6, 9, 3, 7, 5, 8, 4];

export function VoiceNote({ media }: { media: Media }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation(); // don't open the source sheet
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  return (
    <span className="voice">
      <span role="button" tabIndex={0} className="voice-play" onClick={toggle} onKeyDown={(e) => e.key === "Enter" && toggle(e as never)} aria-label={playing ? "Pause recording" : "Play recording"}>
        {playing ? "❚❚" : "▶"}
      </span>
      <span className="voice-bars" aria-hidden>
        {BARS.map((h, i) => (
          <span key={i} style={{ height: h * 2 }} className={i / BARS.length < progress ? "on" : ""} />
        ))}
      </span>
      <span className="voice-time">{media.durationSec ? `0:${String(Math.round(media.durationSec)).padStart(2, "0")}` : ""}</span>
      <audio
        ref={ref}
        src={media.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
      />
    </span>
  );
}
