import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { library } from "../lib/events";
import { isNoTrack, setNoTrack } from "../lib/analytics";

type Range = "24h" | "7d" | "30d";
type Point = { t: string; visitors: number; pageViews: number };
type Stats = {
  range: Range;
  visitors: number;
  pageViews: number;
  series: Point[];
  path: Record<string, number>;
  dev: Record<string, number>;
  cty: Record<string, number>;
  ref: Record<string, number>;
  ev: Record<string, number>;
  hist: Record<string, number>;
  model: Record<string, number>;
};
type State = { kind: "loading" } | { kind: "login"; error?: string } | { kind: "setup" } | { kind: "error"; text: string } | { kind: "ready"; stats: Stats };

const RANGES: { id: Range; label: string }[] = [
  { id: "24h", label: "24 hours" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

const HIST_LABELS: Record<string, string> = {
  answered: "Answered",
  cached: "Answered from cache",
  "limit-day": "Hit the daily limit",
  "limit-minute": "Asked too fast",
  "limit-busy": "Turned away (site busy)",
  offline: "Models unreachable",
  trick: "Tried to break the rules",
};

const fmt = new Intl.NumberFormat();
const countryName = (() => {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    return (c: string) => (c === "Unknown" ? "Unknown" : dn.of(c) ?? c);
  } catch {
    return (c: string) => c;
  }
})();

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
const sorted = (o: Record<string, number>) => Object.entries(o).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

export function Admin() {
  const [range, setRange] = useState<Range>("24h");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [noTrack, setNo] = useState(isNoTrack);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const title = document.title;
    document.title = "WasApp admin";
    return () => {
      meta.remove();
      document.title = title;
    };
  }, []);

  const load = useCallback(async (r: Range) => {
    setState((s) => (s.kind === "ready" ? s : { kind: "loading" }));
    try {
      const res = await fetch(`/api/admin?range=${r}`, { credentials: "same-origin" });
      if (res.status === 401) return setState({ kind: "login" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return setState({ kind: "error", text: `The stats could not load (${body.error ?? res.status}). Try again in a moment.` });
      setState({ kind: "ready", stats: body as Stats });
    } catch {
      setState({ kind: "error", text: "The stats could not load. Check your connection and try again." });
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [range, load]);

  const login = async (user: string, pass: string) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", user, pass }),
    }).catch(() => null);
    if (res?.ok) {
      setNoTrack(true);
      setNo(true);
      return load(range);
    }
    if (res?.status === 503) return setState({ kind: "setup" });
    setState({
      kind: "login",
      error: res?.status === 429 ? "Too many tries. Wait 15 minutes, then try again." : res ? "That username or password is wrong." : "Couldn't reach the server. Try again.",
    });
  };

  const logout = async () => {
    await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) }).catch(() => {});
    setState({ kind: "login" });
  };

  if (state.kind === "loading") return <div className="adm-center" aria-busy="true"><p className="adm-muted">Loading…</p></div>;
  if (state.kind === "login") return <Login error={state.error} onSubmit={login} />;
  if (state.kind === "setup")
    return (
      <div className="adm-center">
        <div className="adm-card adm-login">
          <h1>Admin isn't set up yet</h1>
          <p className="adm-muted">
            Add <code>ADMIN_USER</code> and <code>ADMIN_PASSWORD</code> in Vercel → Project → Settings → Environment Variables, then redeploy.
          </p>
        </div>
      </div>
    );

  return (
    <div className="adm">
      <header className="adm-head">
        <div className="adm-brand">
          <img src="/favicon.svg" width="28" height="28" alt="" />
          <h1>WasApp analytics</h1>
        </div>
        <div className="adm-seg" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={range === r.id} className={range === r.id ? "is-on" : ""} onClick={() => setRange(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        <div className="adm-actions">
          <button type="button" className="adm-btn" onClick={() => load(range)}>Refresh</button>
          <button type="button" className="adm-btn" onClick={logout}>Log out</button>
        </div>
      </header>
      {state.kind === "error" ? (
        <main className="adm-main"><p className="adm-card adm-error" role="alert">{state.text}</p></main>
      ) : (
        <Dashboard stats={state.stats} noTrack={noTrack} onNoTrack={(on) => { setNoTrack(on); setNo(on); }} />
      )}
    </div>
  );
}

function Login({ error, onSubmit }: { error?: string; onSubmit: (u: string, p: string) => Promise<unknown> }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await onSubmit(user, pass);
    setBusy(false);
  };
  return (
    <div className="adm-center">
      <form className="adm-card adm-login" onSubmit={submit}>
        <img src="/favicon.svg" width="44" height="44" alt="" />
        <h1>WasApp admin</h1>
        <label>
          Username
          <input autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} required autoFocus />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required />
        </label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button type="submit" className="adm-primary" disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
      </form>
    </div>
  );
}

function Dashboard({ stats, noTrack, onNoTrack }: { stats: Stats; noTrack: boolean; onNoTrack: (on: boolean) => void }) {
  const titles = useMemo(() => new Map(library.map((e) => [e.slug, e.title])), []);
  const chats: Record<string, number> = {};
  const pages: Record<string, number> = {};
  for (const [p, n] of Object.entries(stats.path)) {
    const m = p.match(/^\/e\/([a-z0-9-]+)$/);
    if (m) chats[titles.get(m[1]) ?? m[1]] = (chats[titles.get(m[1]) ?? m[1]] ?? 0) + n;
    else pages[p === "/" ? "Chat list (home)" : p === "/historian" ? "Ask Historian" : p] = n;
  }
  const questions = sum(stats.hist);
  const modes = Object.fromEntries(
    Object.entries(stats.ev)
      .filter(([k]) => k.startsWith("mode-"))
      .map(([k, n]) => [{ "mode-live": "Live", "mode-catchup": "Catch up", "mode-highlights": "Highlights", "mode-all": "Show all" }[k] ?? k, n]),
  );
  const tiles = [
    { label: "Visitors", value: stats.visitors, note: `${fmt.format(stats.ev.new ?? 0)} first-time` },
    { label: "Page views", value: stats.pageViews },
    { label: "Chats opened", value: sum(chats) },
    { label: "Chats read to the end", value: stats.ev.finish ?? 0 },
    { label: "Historian questions", value: questions, note: `${fmt.format((stats.hist.answered ?? 0) + (stats.hist.cached ?? 0))} answered` },
    { label: "Shares", value: stats.ev.share ?? 0, note: `${fmt.format(stats.ev.source ?? 0)} sources opened` },
  ];
  return (
    <main className="adm-main">
      <section className="adm-tiles" aria-label="Totals">
        {tiles.map((t) => (
          <div key={t.label} className="adm-card adm-tile">
            <span className="adm-tile-label">{t.label}</span>
            <strong>{fmt.format(t.value)}</strong>
            {t.note && <span className="adm-muted">{t.note}</span>}
          </div>
        ))}
      </section>

      <section className="adm-card adm-chart-card">
        <h2>{stats.range === "24h" ? "Visitors per hour" : "Visitors per day"}</h2>
        <Bars series={stats.series} hourly={stats.range === "24h"} />
      </section>

      <section className="adm-grid">
        <Table title="Chats opened" rows={sorted(chats)} empty="No chats opened yet." />
        <Table title="Other pages" rows={sorted(pages)} empty="No visits yet." />
        <Table title="Historian" rows={sorted(stats.hist).map(([k, n]) => [HIST_LABELS[k] ?? k, n])} empty="No questions yet." />
        <Table title="Models that answered" rows={sorted(stats.model).map(([k, n]) => [k.replace(/^(groq|gemini)\//, "$1 · "), n])} empty="No answers yet." />
        <Table title="Countries" rows={sorted(stats.cty).map(([k, n]) => [countryName(k), n])} empty="No visits yet." />
        <Table title="Devices" rows={sorted(stats.dev)} empty="No visits yet." />
        <Table title="Came from" rows={sorted(stats.ref)} empty="No referring sites yet (direct visits aren't listed)." />
        <Table title="Reading modes picked" rows={sorted(modes)} empty="Nobody changed mode yet." />
      </section>

      <footer className="adm-foot">
        <label className="adm-check">
          <input type="checkbox" checked={noTrack} onChange={(e) => onNoTrack(e.target.checked)} />
          Don't count my visits on this browser
        </label>
        <p className="adm-muted">
          Times are in your time zone. Visitors are counted by an anonymous id in each browser; no cookies or IP addresses are stored.
          {stats.range === "24h" && " The tables for 24 hours cover the last two calendar days (UTC)."}
        </p>
      </footer>
    </main>
  );
}

function Table({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const max = rows[0]?.[1] ?? 0;
  return (
    <div className="adm-card adm-table">
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="adm-muted">{empty}</p>
      ) : (
        <table>
          <tbody>
            {rows.slice(0, 12).map(([k, n]) => (
              <tr key={k}>
                <th scope="row">
                  <span className="adm-meter" style={{ width: `${(n / max) * 100}%` }} aria-hidden />
                  <span>{k}</span>
                </th>
                <td>{fmt.format(n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Bars({ series, hourly }: { series: Point[]; hourly: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 960;
  const H = 220;
  const pad = { l: 36, r: 8, t: 12, b: 26 };
  const max = Math.max(4, ...series.map((p) => p.visitors));
  const step = Math.pow(10, Math.floor(Math.log10(max))) * (max / Math.pow(10, Math.floor(Math.log10(max))) > 5 ? 2 : 1);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const cw = (W - pad.l - pad.r) / series.length;
  const bw = Math.max(2, cw - 2);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const label = (t: string, long = false) => {
    const d = new Date(t);
    return hourly
      ? d.toLocaleTimeString([], { hour: "numeric", ...(long ? { minute: "2-digit", weekday: "short" } : {}) })
      : d.toLocaleDateString([], { day: "numeric", month: "short", ...(long ? { weekday: "short" } : {}) });
  };
  const every = Math.ceil(series.length / 8);
  const h = hover !== null ? series[hover] : null;
  return (
    <div className="adm-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${hourly ? "Visitors per hour, last 24 hours" : `Visitors per day, last ${series.length} days`}. Peak ${max}.`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="adm-grid-line" />
            <text x={pad.l - 8} y={y(t)} className="adm-axis" textAnchor="end" dominantBaseline="middle">{t}</text>
          </g>
        ))}
        {series.map((p, i) => {
          const x = pad.l + i * cw + 1;
          const hgt = Math.max(0, y(0) - y(p.visitors));
          const r = Math.min(4, bw / 2, hgt);
          return (
            <g key={p.t}>
              {hgt > 0 && (
                <path
                  className={`adm-bar${hover === i ? " is-hover" : ""}`}
                  d={`M${x},${y(0)} V${y(p.visitors) + r} Q${x},${y(p.visitors)} ${x + r},${y(p.visitors)} H${x + bw - r} Q${x + bw},${y(p.visitors)} ${x + bw},${y(p.visitors) + r} V${y(0)} Z`}
                />
              )}
              <rect x={pad.l + i * cw} y={pad.t} width={cw} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} />
              {i % every === 0 && (
                <text x={x + bw / 2} y={H - 8} className="adm-axis" textAnchor="middle">{label(p.t)}</text>
              )}
            </g>
          );
        })}
        <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} className="adm-base-line" />
      </svg>
      {h && hover !== null && (
        <div className="adm-tip" style={{ left: `${((pad.l + hover * cw + cw / 2) / W) * 100}%` }}>
          <strong>{label(h.t, true)}</strong>
          <span>{fmt.format(h.visitors)} visitors</span>
          <span>{fmt.format(h.pageViews)} page views</span>
        </div>
      )}
      <details className="adm-details">
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr><th scope="col">{hourly ? "Hour" : "Day"}</th><th scope="col">Visitors</th><th scope="col">Page views</th></tr>
          </thead>
          <tbody>
            {series.map((p) => (
              <tr key={p.t}><th scope="row">{label(p.t, true)}</th><td>{p.visitors}</td><td>{p.pageViews}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
