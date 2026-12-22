// The reader's conversation with Dastan, the Historian: kept on this device, sent to /api/historian.
// When the Historian can't be reached, answers come from a keyword search of the records instead,
// so the feature never leaves the reader with nothing.
import { useSyncExternalStore } from "react";
import type { HistoryEvent, Source } from "../engine/types";
import { library, loadEvent } from "./events";
import { navigate } from "./router";
import { docsOf, rank } from "./historianSearch";

export const HISTORIAN = { name: "Dastan", role: "Historian", avatar: "/historian.svg" };

export interface Quote {
  slug: string;
  story: string;
  id: string;
  from: string;
  name: string;
  avatar?: string;
  text: string;
  t: string;
  approx: boolean;
  source: Source | null;
}

export type Turn =
  | { id: string; role: "user"; text: string; slug?: string; forward?: Quote }
  | {
      id: string;
      role: "historian";
      text: string;
      quotes: Quote[];
      followups: string[];
      kind?: "answer" | "offline" | "limit" | "slow" | "error";
    };

interface Quota {
  limit: number;
  remaining: number;
  resetsAt: string;
}

interface State {
  turns: Turn[];
  pending: boolean;
  quota: Quota | null;
  /** The story the conversation is about, or undefined for all stories. */
  slug?: string;
}

const KEY = "wasapp-historian-v1";
const DEVICE_KEY = "wasapp-device";
const listeners = new Set<() => void>();

function restore(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && Array.isArray(saved.turns)) return { turns: saved.turns.slice(-60), pending: false, quota: null, slug: saved.slug };
  } catch {
    /* fresh start */
  }
  return { turns: [], pending: false, quota: null };
}

let state: State = typeof localStorage === "undefined" ? { turns: [], pending: false, quota: null } : restore();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ turns: state.turns.slice(-60), slug: state.slug }));
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l());
}

export function useHistorian(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

function device(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "anonymous-device";
  }
}

const uid = () => Math.random().toString(36).slice(2, 10);

// A message on its way from a story's source sheet to the Historian's composer.
let pendingForward: Quote | null = null;
export function forwardToHistorian(q: Quote) {
  pendingForward = q;
  navigate(`/historian?story=${q.slug}`);
}
export function takeForward(): Quote | null {
  const q = pendingForward;
  pendingForward = null;
  return q;
}

export function setStory(slug: string | undefined) {
  if (slug !== state.slug) set({ slug });
}

export function clearConversation() {
  set({ turns: [] });
}

export async function refreshQuota() {
  try {
    const r = await fetch("/api/historian", { headers: { "x-wasapp-device": device() } });
    if (r.ok) set({ quota: (await r.json()) as Quota });
  } catch {
    /* offline: keep the last known quota */
  }
}

/** A message from a story, as a quote card, for forwarding. */
export function quoteFrom(event: HistoryEvent, id: string): Quote | undefined {
  const m = event.messages.find((x) => x.id === id);
  if (!m) return undefined;
  const member = event.members.find((x) => x.id === m.from);
  return {
    slug: event.slug,
    story: event.title,
    id: m.id,
    from: m.from,
    name: m.from === "narrator" ? "Narrator" : member?.name ?? m.from,
    avatar: member?.avatar?.src,
    text: m.text ?? m.media?.caption ?? "",
    t: m.t,
    approx: m.approx,
    source: m.source ?? null,
  };
}

/** Keyword search of the records on this device, used when the Historian is offline. */
async function searchRecords(question: string, slug?: string): Promise<Quote[]> {
  const slugs = slug ? [slug] : library.map((e) => e.slug);
  const events = (await Promise.all(slugs.map((s) => loadEvent(s)))).filter((e): e is HistoryEvent => !!e);
  const hits = rank(events.flatMap(docsOf), question, 6).filter((h) => h.doc.msg.from !== "narrator");
  return hits
    .slice(0, 3)
    .map((h) => quoteFrom(events.find((e) => e.slug === h.doc.slug)!, h.doc.msg.id))
    .filter((q): q is Quote => !!q);
}

function resetIn(at?: string | number) {
  const ms = at === undefined ? 0 : (typeof at === "number" ? at : Date.parse(at)) - Date.now();
  if (!(ms > 0)) return "soon";
  const h = Math.floor(ms / 3600000);
  const m = Math.round((ms % 3600000) / 60000);
  return h ? `in ${h} h ${m} min` : `in ${m} min`;
}

export async function ask(question: string, opts: { forward?: Quote } = {}) {
  const text = question.trim().slice(0, 400);
  if ((!text && !opts.forward) || state.pending) return;
  const slug = opts.forward?.slug ?? state.slug;
  const history = state.turns
    .filter((t) => t.role === "user" || t.kind === "answer")
    .slice(-4)
    .map((t) => ({ role: t.role, text: t.text }));
  set({
    turns: [...state.turns, { id: uid(), role: "user", text, slug, forward: opts.forward }],
    pending: true,
    slug,
  });

  const reply = (t: Omit<Extract<Turn, { role: "historian" }>, "id" | "role">) =>
    set({ turns: [...state.turns, { id: uid(), role: "historian", ...t }], pending: false });

  let res: Response | null = null;
  let body: Record<string, unknown> = {};
  try {
    res = await fetch("/api/historian", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-wasapp-device": device() },
      body: JSON.stringify({
        question: text,
        slug,
        forward: opts.forward ? { slug: opts.forward.slug, id: opts.forward.id } : undefined,
        history,
      }),
      signal: AbortSignal.timeout(45000),
    });
    body = await res.json().catch(() => ({}));
  } catch {
    res = null;
  }

  const quota = typeof body.remaining === "number" ? (body as unknown as Quota) : state.quota;
  if (quota) state = { ...state, quota };

  if (res?.ok && typeof body.answer === "string") {
    return reply({ text: body.answer, quotes: (body.quotes as Quote[]) ?? [], followups: (body.followups as string[]) ?? [], kind: "answer" });
  }
  if (res?.status === 429 && body.error === "day") {
    return reply({
      text: `You've used today's ${quota?.limit ?? 20} free questions. They come back ${resetIn(quota?.resetsAt)}. Your chats keep playing as normal.`,
      quotes: [],
      followups: [],
      kind: "limit",
    });
  }
  if (res?.status === 429) {
    return reply({ text: "That's a lot of questions at once! Give me a minute to catch my breath, then ask again.", quotes: [], followups: [], kind: "slow" });
  }
  if (res?.status === 400) {
    return reply({ text: "I couldn't read that question. Try asking it another way?", quotes: [], followups: [], kind: "error" });
  }
  // Offline, timed out or very busy: answer from the records on this device.
  const quotes = opts.forward ? [opts.forward] : await searchRecords(text, slug).catch(() => []);
  reply({
    text: quotes.length
      ? "I can't reach my notes right now, so here's what the records themselves say. Tap one to read it in the chat."
      : "I can't reach my notes right now, and I found nothing in the records that matches. Try again in a little while.",
    quotes,
    followups: [],
    kind: "offline",
  });
}

/** Opening suggestions for a story, or for the whole library. */
export function starters(slug?: string): string[] {
  const by: Record<string, string[]> = {
    "pakistan-1947": ["Why did Jinnah accept a smaller Pakistan?", "What did Jinnah promise minorities on 11 August?", "What happened at midnight on 14 August?"],
    "mohenjo-daro": ["Who first noticed the ruins?", "Why were the seals such a puzzle?", "What did Marshall announce in 1924?"],
    "muslim-league-1906": ["Why did the Simla deputation matter?", "What did Lord Minto promise?", "How was the Muslim League founded?"],
    "hitler-stalin-pact": ["What was in the secret protocol?", "Why did Stalin trust Hitler?", "How did the pact end?"],
    "alexander-porus": ["How did Porus lose the battle?", "What did Porus say to Alexander?", "Why did Alexander's army turn back?"],
    "indian-corps-1914": ["Why were Indian soldiers fighting in Europe?", "What exactly did Khudadad Khan do?", "How did Ayub Khan trick the Germans?"],
    "k2": ["Why is K2 called K2?", "Who first saw K2 up close?", "Why did the Duke of the Abruzzi give up?"],
    "titanic-1912": ["Why didn't the Californian help?", "When did Carpathia hear the distress call?", "What was the last message from Titanic?"],
    "apollo13-1970": ["What went wrong on Apollo 13?", "How did they get home?", "Who said 'Houston, we've had a problem'?"],
    "cuban-missile-crisis": ["Why did Khrushchev put missiles in Cuba?", "What was the secret deal over Turkey?", "How close did they come to nuclear war?"],
    "wright-1903": ["How long was the first flight?", "Why did the Wrights choose Kitty Hawk?", "Who believed in them first?"],
  };
  return slug && by[slug] ? by[slug] : ["How was Pakistan made?", "How was Mohenjo-daro discovered?", "Why didn't the Californian save Titanic's passengers?"];
}
