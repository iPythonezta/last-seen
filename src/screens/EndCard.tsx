import { useState } from "react";
import type { HistoryEvent } from "../engine/types";
import { navigate } from "../lib/router";
import { shareEvent } from "../lib/shareImage";

export function EndCard({ event, onRestart }: { event: HistoryEvent; onRestart: () => void }) {
  const [status, setStatus] = useState<"" | "working" | "shared" | "downloaded" | "failed">("");

  const share = async () => {
    setStatus("working");
    try {
      setStatus(await shareEvent(event));
    } catch {
      setStatus("failed");
    }
  };

  return (
    <section className="endcard" aria-label="What happened next">
      <p className="endcard-kicker">What happened next</p>
      <p className="endcard-body">{event.whatHappenedNext}</p>
      <div className="endcard-actions">
        <button type="button" className="btn btn-primary" onClick={share} disabled={status === "working"}>
          {status === "working" ? "Making image…" : "Share key moments"}
        </button>
        <button type="button" className="btn btn-historian" onClick={() => navigate(`/historian?story=${event.slug}`)}>
          <img src="/historian.svg" alt="" width={20} height={20} />
          Ask Historian
        </button>
        <button type="button" className="btn" onClick={onRestart}>Read again</button>
        <button type="button" className="btn" onClick={() => navigate("/")}>More stories</button>
      </div>
      {status === "downloaded" && <p className="endcard-note">Image saved to your downloads.</p>}
      {status === "failed" && <p className="endcard-note">Couldn't make the image on this device.</p>}
      <h3 className="endcard-h">Sources</h3>
      <ul className="endcard-sources">
        {event.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span>{s.ref}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
