// Anonymous usage counts for the owner's dashboard (/admin). A random id kept in this browser,
// the page path and a few named events. No cookies, no personal data. Never counted: local
// development, and any browser where the owner has logged in to the dashboard.

const VID = "wasapp-vid";
const OFF = "wasapp-notrack";

type Event = "pv" | "new" | "finish" | "share" | "source" | `mode-${"live" | "catchup" | "highlights" | "all"}`;

function enabled() {
  try {
    if (localStorage.getItem(OFF) === "1") return false;
  } catch {
    /* private mode: still count */
  }
  return !/^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
}

function visitor(): { id: string; isNew: boolean } {
  try {
    const old = localStorage.getItem(VID);
    if (old) return { id: old, isNew: false };
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(VID, id);
    return { id, isNew: true };
  } catch {
    return { id: "anon0000000000", isNew: false };
  }
}

/** Only the path shape: "/", "/e/<slug>", "/historian". The admin page is never counted. */
function pathNow() {
  const p = location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
  return /^\/(e\/[a-z0-9-]+|historian)?$/.test(p) ? p : null;
}

function send(e: Event, extra: Record<string, string> = {}) {
  if (!enabled()) return;
  const p = pathNow();
  if (!p) return;
  const body = JSON.stringify({ e, p, v: visitor().id, ...extra });
  if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "text/plain" }))) {
    fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
  }
}

export function track(e: Exclude<Event, "pv" | "new">) {
  send(e);
}

let last = "";
function pageView() {
  const p = pathNow();
  if (!p || p === last) return;
  const first = last === "";
  last = p;
  let r = "";
  if (first && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, "");
      if (host !== location.hostname) r = host;
    } catch {
      /* no referrer */
    }
  }
  if (first && visitor().isNew) send("new");
  send("pv", r ? { r } : {});
}

/** Call once at start-up: counts this page and every in-app navigation. */
export function startAnalytics() {
  pageView();
  window.addEventListener("popstate", pageView);
}

/** The owner's own visits are not counted once they have logged in on this browser. */
export function setNoTrack(on: boolean) {
  try {
    if (on) localStorage.setItem(OFF, "1");
    else localStorage.removeItem(OFF);
  } catch {
    /* ignore */
  }
}
export const isNoTrack = () => {
  try {
    return localStorage.getItem(OFF) === "1";
  } catch {
    return false;
  }
};
