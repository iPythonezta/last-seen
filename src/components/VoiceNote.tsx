import { useRef, useState } from "react";
import type { Media, Member } from "../engine/types";
import { Avatar } from "./Avatar";

const BARS = [4, 7, 11, 6, 14, 9, 5, 10, 16, 8, 12, 6, 9, 13, 5, 8, 12, 4, 9, 6, 11, 5, 8, 14, 7, 10, 5, 9];
const RATES = [1, 1.5, 2];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function VoiceNote({ media, member, colorIndex }: { media: Media; member?: Member; colorIndex: number }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(1);
  // Trust the file's real length once it loads; the JSON value is only a first guess.
  const [duration, setDuration] = useState(media.durationSec ?? 0);
  const progress = duration ? Math.min(1, Math.max(0, time / duration)) : 0;

  const stop = (e: React.SyntheticEvent) => e.stopPropagation(); // keep taps off the source sheet

  const toggle = (e: React.SyntheticEvent) => {
    stop(e);
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  const seek = (e: React.MouseEvent<HTMLSpanElement>) => {
    stop(e);
    const a = ref.current;
    if (!a || !duration) return;
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    a.currentTime = f * duration;
    setTime(a.currentTime);
  };

  const cycleRate = (e: React.SyntheticEvent) => {
    stop(e);
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next);
    if (ref.current) ref.current.playbackRate = next;
  };

  return (
    <span className="voice">
      <button type="button" className="voice-play" onClick={toggle} aria-label={playing ? "Pause voice message" : "Play voice message"}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="26" height="26"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5.1v13.8L19 12z" fill="currentColor" /></svg>
        )}
      </button>
      <span className="voice-mid">
        <span className="voice-bars" onClick={seek} aria-hidden>
          {BARS.map((h, i) => (
            <span key={i} style={{ height: h + 2 }} className={i / BARS.length < progress ? "on" : ""} />
          ))}
          <span className="voice-knob" style={{ left: `calc(${progress} * (100% - 12px))` }} />
        </span>
        <span className="voice-time">{fmt(playing || time ? time : duration)}</span>
      </span>
      {playing || time ? (
        <button type="button" className="voice-rate" onClick={cycleRate} aria-label={`Playback speed ${rate}x`}>{rate}×</button>
      ) : (
        <span className="voice-avatar">
          <Avatar member={member} colorIndex={colorIndex} size={44} />
          <svg className="voice-mic" viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1a7 7 0 0 0 6-6.9z" fill="currentColor" /></svg>
        </span>
      )}
      <audio
        ref={ref}
        src={media.src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setTime(0); }}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
    </span>
  );
}
