// Parses NASA's Apollo 13 Technical Air-to-Ground Voice Transcription (AS13_TEC.txt).
// Entry format: a line "GGG:MM:SS SPEAKER", then the spoken text on the following line(s).
// Usage: npx tsx scripts/parse-apollo13.ts 055:52:00 056:10:00   (prints entries as JSON)
import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface TecEntry {
  get: string; // "055:55:20"
  speaker: string; // CDR, CMP, LMP, CC, ...
  text: string;
}

export const TEC_PATH = join(import.meta.dirname, "..", "sources", "apollo13-1970", "AS13_TEC.txt");
export const TEC_URL = "https://apollojournals.org/alsj/a13/AS13_TEC.txt";

export function parseTEC(path = TEC_PATH): TecEntry[] {
  const lines = readFileSync(path, "latin1").replace(/\r/g, "").split("\n");
  const head = /^(\d{3}:\d{2}:\d{2}) ([A-Z][A-Z0-9-]*)\s*$/;
  const out: TecEntry[] = [];
  let cur: TecEntry | null = null;
  for (const line of lines) {
    const m = line.match(head);
    if (m) {
      if (cur) out.push(cur);
      cur = { get: m[1], speaker: m[2], text: "" };
    } else if (cur && line.trim()) {
      cur.text = cur.text ? `${cur.text} ${line.trim()}` : line.trim();
    }
  }
  if (cur) out.push(cur);
  return out;
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("parse-apollo13.ts")) {
  const [from = "000:00:00", to = "999:99:99"] = process.argv.slice(2);
  const entries = parseTEC().filter((e) => e.get >= from && e.get <= to);
  console.log(JSON.stringify(entries, null, 2));
}
