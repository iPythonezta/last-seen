// Builds data/events/apollo13-1970.json from NASA's 1970 transcript.
// Every crew/ground message is looked up in AS13_TEC.txt by GET + speaker, so its words come
// straight from the record. A pick may only shorten the text (cuts marked "…") or fix listed
// scan errors; the validator checks that. Narrator lines are our own context, clearly labelled.
// Usage: npx tsx scripts/build-apollo13.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseTEC, TEC_URL } from "./parse-apollo13";
import type { HistoryEvent, Message } from "../src/engine/types";

const LAUNCH_CST = Date.UTC(1970, 3, 11, 13, 13, 0); // 13:13:00 CST, 11 Apr 1970 (GET 000:00:00)
const SPEAKERS: Record<string, string> = { CDR: "lovell", CMP: "swigert", LMP: "haise", CC: "houston" };

const TEC_SOURCE = "Apollo 13 Technical Air-to-Ground Voice Transcription, NASA MSC, April 1970";
const AFJ_URL = "https://apollojournals.org/afj/ap13fj/08day3-problem.html";

type Pick =
  | { get: string; who: keyof typeof SPEAKERS; text?: string; fixes?: [string, string][]; highlight?: boolean }
  | { get: string; narrator: string; highlight?: boolean; basedOn?: { title: string; ref: string; url: string } };

const picks: Pick[] = [
  { get: "055:45:50", narrator: "Monday 13 April 1970, evening in Houston. Apollo 13 is 55 hours and nearly 200,000 miles into its trip to the Moon. The crew has just finished a TV broadcast from the spacecraft." },
  { get: "055:45:55", narrator: "In this chat: Jim Lovell, Jack Swigert and Fred Haise aboard the command module Odyssey, docked to the lunar module Aquarius. “Houston” is the CAPCOM in Mission Control, astronaut Jack Lousma: the one person on the ground who talks to the crew." },
  { get: "055:46:01", who: "CC" },
  { get: "055:46:11", who: "CDR", text: "Roger. Sounds good. And this is the crew of Apollo 13 wishing everybody there a nice evening… Good night." },
  { get: "055:46:30", who: "CC" },
  { get: "055:48:40", who: "CC" },
  { get: "055:48:45", who: "CMP" },
  { get: "055:48:46", who: "CC", text: "- - we'd like you to roll right to 060 and null your rates for photography of the Comet Bennett…" },
  { get: "055:49:12", who: "CMP" },
  { get: "055:50:05", who: "CC" },
  { get: "055:51:33", who: "CMP" },
  { get: "055:51:56", who: "CC" },
  { get: "055:52:58", who: "CC", highlight: true },
  { get: "055:53:00", narrator: "A routine chore. Fans inside the two oxygen tanks stir the super-cold contents so the gauges read correctly. Both men in this conversation are called Jack." },
  { get: "055:53:06", who: "CMP" },
  { get: "055:53:07", who: "CC" },
  { get: "055:53:12", who: "CMP" },
  { get: "055:54:53", narrator: "55 hours, 54 minutes, 53 seconds. A bang shakes the spacecraft.", highlight: true },
  { get: "055:55:19", who: "LMP", highlight: true },
  { get: "055:55:20", who: "CDR", highlight: true },
  { get: "055:55:28", who: "CC", highlight: true },
  { get: "055:55:35", who: "CDR", highlight: true },
  {
    get: "055:55:40",
    narrator: "NASA's 1970 transcript, shown here, gives these first words to Haise and Lovell. Later work on the tapes credits the first call, “we've had a problem here”, to Jack Swigert.",
    basedOn: { title: "Apollo 13 Flight Journal, Day 3 part 2", ref: "GET 055:55:19–055:55:35", url: AFJ_URL },
  },
  { get: "055:55:42", who: "CC" },
  { get: "055:55:58", who: "CC" },
  { get: "055:56:10", who: "LMP", text: "Okay. Right now, Houston, the voltage is - is looking good. And we had a pretty large bang associated with the CAUTION AND WARNING there…", highlight: true },
  { get: "055:56:40", who: "CC" },
  {
    get: "055:57:04", who: "LMP",
    text: "Yes. That jolt must have rocked the sensor on - see now - O2 QUANTITY 2. It - was oscillating down around 20 to 60 percent…",
    fixes: [["0^", "O2"], ["6O", "60"]],
  },
  { get: "055:57:30", who: "CDR" },
  { get: "055:58:07", who: "LMP" },
  { get: "055:58:25", who: "LMP" },
  { get: "055:58:29", who: "CC" },
  { get: "055:58:33", who: "LMP" },
  { get: "055:59:33", who: "CDR" },
  { get: "055:59:38", who: "CC" },
  { get: "056:00:00", narrator: "In Mission Control, flight director Gene Kranz's team is trying to work out whether the readings are a real failure or a fault in the instruments." },
  { get: "056:00:35", who: "CC" },
  { get: "056:00:53", who: "LMP" },
  { get: "056:01:08", who: "CC" },
  { get: "056:03:17", who: "LMP" },
  { get: "056:03:20", who: "CC", fixes: [["tryinp", "trying"]], text: "That's affirmative. We're reading you. We're trying to come up with some good ideas for you." },
  { get: "056:06:57", who: "LMP" },
  { get: "056:08:57", who: "CDR", highlight: true },
  { get: "056:09:04", who: "CC", fixes: [["02", "O2"]], text: "O2 QUANTITY number 2 is zero." },
  { get: "056:09:07", who: "CDR", highlight: true },
  { get: "056:09:22", who: "CC" },
  { get: "056:09:29", who: "CDR", highlight: true },
  { get: "056:09:40", narrator: "It is oxygen. One tank has failed and the other is leaking. Odyssey's fuel cells, which make the ship's electricity and water, need that oxygen to work.", highlight: true },
  { get: "056:13:22", who: "CC" },
  { get: "056:13:30", who: "LMP", text: "It's coming out of window 1, right now, Jack…" },
];

const pad = (n: number) => String(n).padStart(2, "0");
function getToCst(get: string): string {
  const [h, m, s] = get.split(":").map(Number);
  const d = new Date(LAUNCH_CST + ((h * 60 + m) * 60 + s) * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

const tec = parseTEC();
// Stable ids from the mission clock, e.g. "055-55-20-cdr" or "055-54-53-n".
const idFor = (p: Pick) => `${p.get.replace(/:/g, "-")}-${"narrator" in p ? "n" : p.who.toLowerCase()}`;
const messages: Message[] = picks.map((p) => {
  const id = idFor(p);
  const t = getToCst(p.get);
  if ("narrator" in p) {
    return { id, t, approx: false, from: "narrator", type: "text", text: p.narrator, highlight: p.highlight, source: p.basedOn };
  }
  const entry = tec.find((e) => e.get === p.get && e.speaker === p.who);
  if (!entry) throw new Error(`No TEC entry for ${p.who} at ${p.get}`);
  const msg: Message = {
    id, t, approx: false, from: SPEAKERS[p.who], type: "text",
    text: p.text ?? entry.text,
    source: { title: TEC_SOURCE, ref: `GET ${p.get}, speaker ${p.who}`, url: TEC_URL },
  };
  if (p.text && p.text !== entry.text) msg.original = entry.text;
  if (p.fixes) msg.fixes = p.fixes;
  if (p.highlight) msg.highlight = true;
  return msg;
});

const event: HistoryEvent & { order: number } = {
  order: 3,
  slug: "apollo13-1970",
  title: "Apollo 13: “We've had a problem”",
  subtitle: "Three astronauts, one bang, and Mission Control trying to understand what just happened, 200,000 miles away.",
  dateLabel: "13 April 1970",
  tone: "tense",
  clocks: [
    { id: "cst", label: "Houston" },
    { id: "get", label: "Mission clock", elapsedFrom: "1970-04-11T13:13:00" },
  ],
  members: [
    { id: "lovell", name: "Jim Lovell", role: "Commander", initials: "JL" },
    { id: "swigert", name: "Jack Swigert", role: "Command module pilot", initials: "JS" },
    { id: "haise", name: "Fred Haise", role: "Lunar module pilot", initials: "FH" },
    { id: "houston", name: "Houston", role: "CAPCOM Jack Lousma", initials: "HO" },
  ],
  messages,
  whatHappenedNext:
    "The Moon landing was called off. With Odyssey losing power, the crew powered up Aquarius, the lunar module, and used it as a lifeboat to swing around the Moon and head home. They lived with cold, little water and rising carbon dioxide, which Mission Control helped them fix with a filter adapter built from spare parts on board. On 17 April 1970 Odyssey splashed down in the Pacific. All three men came home alive.",
  sources: [
    { title: TEC_SOURCE, ref: "GET 055:46:01–056:13:30 (plain text, no copyright asserted by NASA)", url: TEC_URL },
    { title: "Apollo 13 Flight Journal, Day 3 part 2 (for context only)", ref: "Corrected transcript and commentary", url: AFJ_URL },
  ],
  keyMoments: ["055-52-58-cc", "055-55-35-cdr", "056-09-07-cdr", "056-09-29-cdr"],
  suggestedQuestions: [
    { q: "What was the first sign something was wrong?", messageIds: ["055-54-53-n", "055-55-20-cdr", "055-55-35-cdr", "055-56-10-lmp"] },
    { q: "What did the crew see out of the window?", messageIds: ["056-09-07-cdr", "056-09-29-cdr", "056-13-30-lmp"] },
  ],
};

const out = join(import.meta.dirname, "..", "data", "events", "apollo13-1970.json");
writeFileSync(out, JSON.stringify(event, null, 2) + "\n");
console.log(`Wrote ${messages.length} messages to ${out}`);
