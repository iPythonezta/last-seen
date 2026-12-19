// Keyword search over the stories' records, shared by the Historian function (to pick the records the
// model may use) and the app (to answer from the records when the Historian is offline).
// Pure functions: no DOM, no Node APIs.
import type { HistoryEvent, Message } from "../engine/types";

// Type-only imports above: this file also runs as plain Node ESM in the Historian function.
const NARRATOR = "narrator";

export interface Doc {
  slug: string;
  index: number;
  msg: Message;
  speaker: string;
  terms: string[];
}

const STOP = new Set(
  "a an and are as at be been but by did do does for from had has have he her his how i if in into is it its me my no not of on or our she so that the their them then there these they this to us was we were what when where which who whom why will with would you your about after again all also any because before can could each few more most other over same should some such than through too under until up very said say says tell told".split(
    " ",
  ),
);

/** Lower-case word stems, without stop words. Light stemming so "fleeing"/"flee", "seals"/"seal" match. */
export function terms(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)) {
    if (raw.length < 2 || STOP.has(raw)) continue;
    let w = raw;
    if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
    else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
    else if (w.length > 4 && w.endsWith("es")) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
    out.push(w);
  }
  return out;
}

/** Every message with words in it, with the speaker's name folded in so "What did Nehru say" finds Nehru. */
export function docsOf(e: HistoryEvent): Doc[] {
  const names = new Map(e.members.map((m) => [m.id, m.name]));
  const docs: Doc[] = [];
  e.messages.forEach((msg, index) => {
    const words = [msg.text, msg.media?.caption].filter(Boolean).join(" ");
    if (!words) return;
    const speaker = msg.from === NARRATOR ? "Narrator" : names.get(msg.from) ?? msg.from;
    docs.push({ slug: e.slug, index, msg, speaker, terms: terms(`${speaker} ${words}`) });
  });
  return docs;
}

/** BM25 ranking of docs for a query. Returns the best `k` with a positive score, best first. */
export function rank(docs: Doc[], query: string, k: number): { doc: Doc; score: number }[] {
  const q = [...new Set(terms(query))];
  if (!q.length || !docs.length) return [];
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d.terms)) if (q.includes(t)) df.set(t, (df.get(t) ?? 0) + 1);
  const avg = docs.reduce((n, d) => n + d.terms.length, 0) / docs.length;
  const scored: { doc: Doc; score: number }[] = [];
  for (const d of docs) {
    let score = 0;
    for (const t of q) {
      const n = df.get(t);
      if (!n) continue;
      let tf = 0;
      for (const x of d.terms) if (x === t) tf++;
      if (!tf) continue;
      const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
      score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (d.terms.length / avg)));
    }
    // Real people's words are what readers ask about; narrator lines are context.
    if (score > 0) scored.push({ doc: d, score: d.msg.from === NARRATOR ? score * 0.85 : score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, k);
}
