import { NARRATOR, type HistoryEvent, type Message } from "./types";

/** Lowercased words with surrounding punctuation stripped. Cut markers and dashes are dropped. */
export function words(s: string): string[] {
  return s
    .split(/\s+/)
    .map((w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((w) => w.length > 0);
}

/** True if every word of `text` appears in `original`, in order (words may only be removed). */
export function isFaithful(text: string, original: string, fixes: [string, string][] = []): boolean {
  // A fix may span several words: OCR often splits one word ("13 th", "through¬ out").
  const fx = fixes.map(([from, to]) => [words(from), words(to)] as const);
  const src = words(original);
  const orig: string[] = [];
  for (let k = 0; k < src.length; ) {
    const hit = fx.find(([from]) => from.length > 0 && from.every((w, j) => src[k + j] === w));
    if (hit) { orig.push(...hit[1]); k += hit[0].length; } else orig.push(src[k++]);
  }
  let i = 0;
  for (const w of words(text)) {
    while (i < orig.length && orig[i] !== w) i++;
    if (i === orig.length) return false;
    i++;
  }
  return true;
}

const EMOJI = /\p{Extended_Pictographic}/u;

function checkMessage(e: HistoryEvent, m: Message, memberIds: Set<string>): string[] {
  const errs: string[] = [];
  const at = `message ${m.id}`;
  if (!m.id) errs.push(`message at ${m.t} has no id`);
  if (Number.isNaN(Date.parse(m.t + "Z"))) errs.push(`${at}: bad time "${m.t}"`);
  if (typeof m.approx !== "boolean") errs.push(`${at}: approx must be true or false`);
  if (m.from !== NARRATOR && !memberIds.has(m.from)) errs.push(`${at}: unknown member "${m.from}"`);

  const isPerson = m.from !== NARRATOR;
  if (isPerson) {
    // The non-negotiable rule: every word from a real person must trace to a record.
    if (!m.source?.title || !m.source.ref || !m.source.url) errs.push(`${at}: needs source title, ref and url`);
    if ((m.type === "text" || m.type === "audio" || m.type === "note") && !m.text) errs.push(`${at}: needs text`);
    if (m.text && m.original && !isFaithful(m.text, m.original, m.fixes)) {
      errs.push(`${at}: text has words that are not in the original record`);
    }
    if (m.fixes && !m.original) errs.push(`${at}: fixes need an original`);
    if (m.plain !== undefined && (!m.text || m.plain.trim() === m.text.trim())) errs.push(`${at}: plain must reword a text message`);
  }
  if (m.type === "image" || m.type === "audio") {
    if (!m.media?.src || !m.media.credit || !m.media.license || !m.media.sourceUrl) {
      errs.push(`${at}: media needs src, credit, license and sourceUrl`);
    }
  }
  if (e.tone === "tragic") {
    if (m.reactions?.length) errs.push(`${at}: no reactions in a tragic event`);
    if (m.text && EMOJI.test(m.text)) errs.push(`${at}: no emojis in a tragic event`);
    if ((m.type === "join" || m.type === "leave") && isPerson) {
      errs.push(`${at}: in a tragic event only the narrator announces arrivals and departures`);
    }
  }
  return errs;
}

export function validateEvent(e: HistoryEvent, fileSlug?: string): string[] {
  const errs: string[] = [];
  for (const k of ["slug", "title", "subtitle", "dateLabel", "tone", "whatHappenedNext"] as const) {
    if (!e[k]) errs.push(`missing ${k}`);
  }
  if (e.quietFrom !== undefined && Number.isNaN(Date.parse(e.quietFrom + "Z"))) errs.push(`bad quietFrom "${e.quietFrom}"`);
  if (fileSlug && e.slug !== fileSlug) errs.push(`slug "${e.slug}" does not match file name "${fileSlug}"`);
  if (!e.clocks?.length) errs.push("needs at least one clock");
  if (!e.members?.length) errs.push("needs members");
  if (!e.messages?.length) errs.push("needs messages");
  if (!e.sources?.length) errs.push("needs a sources list");
  if (errs.length) return errs;

  const memberIds = new Set(e.members.map((m) => m.id));
  for (const m of e.members) {
    if ((m.about || m.facts?.length) && (!m.aboutSource?.title || !m.aboutSource?.url)) {
      errs.push(`member ${m.id}: about/facts need aboutSource title and url`);
    }
    if (m.avatar && (!m.avatar.src || !m.avatar.credit || !m.avatar.license || !m.avatar.sourceUrl)) {
      errs.push(`member ${m.id}: avatar needs src, credit, license and sourceUrl`);
    }
  }
  for (const id of e.pov ?? []) if (!memberIds.has(id)) errs.push(`pov names unknown member ${id}`);
  const seen = new Set<string>();
  let prev = -Infinity;
  for (const m of e.messages) {
    if (seen.has(m.id)) errs.push(`duplicate message id ${m.id}`);
    seen.add(m.id);
    const t = Date.parse(m.t + "Z");
    if (t < prev) errs.push(`message ${m.id} is out of time order`);
    prev = t;
    errs.push(...checkMessage(e, m, memberIds));
  }
  for (const sq of e.suggestedQuestions ?? []) {
    for (const id of sq.messageIds) if (!seen.has(id)) errs.push(`suggested question "${sq.q}" points at unknown message ${id}`);
  }
  for (const id of e.keyMoments ?? []) if (!seen.has(id)) errs.push(`keyMoments points at unknown message ${id}`);
  return errs;
}
