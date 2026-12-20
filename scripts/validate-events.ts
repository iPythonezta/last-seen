// Validates every data/events/<slug>.json and writes data/events/index.json.
// Runs before every build, so an event that breaks the "never invent words" rule can't be deployed.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateEvent } from "../src/engine/validate";
import { toMs } from "../src/engine/timeline";
import type { EventSummary, HistoryEvent } from "../src/engine/types";

const dir = join(import.meta.dirname, "..", "data", "events");
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json");

/** The chat-list preview line: the second key moment (or first highlight) with its sender's first name. */
function previewOf(e: HistoryEvent): EventSummary["preview"] {
  const byId = new Map(e.messages.map((m) => [m.id, m]));
  const m = (e.keyMoments ?? []).map((id) => byId.get(id))[1] ?? e.messages.find((x) => x.highlight && x.text);
  if (!m?.text) return undefined;
  const member = e.members.find((x) => x.id === m.from);
  const name = member ? (member.short ?? member.name.split(" ")[0]) : "Narrator";
  return { from: name, text: m.text, name: member?.name ?? "Narrator", avatar: member?.avatar?.src };
}

let failed = false;
const summaries: (EventSummary & { order: number })[] = [];

for (const file of files) {
  const slug = file.replace(/\.json$/, "");
  let e: HistoryEvent & { order?: number };
  try {
    e = JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (err) {
    console.error(`✗ ${file}: not valid JSON (${(err as Error).message})`);
    failed = true;
    continue;
  }
  const errs = validateEvent(e, slug);
  if (errs.length) {
    failed = true;
    console.error(`✗ ${file}\n  - ${errs.join("\n  - ")}`);
    continue;
  }
  const first = toMs(e.messages[0].t);
  const last = toMs(e.messages[e.messages.length - 1].t);
  summaries.push({
    order: e.order ?? 99,
    slug: e.slug,
    title: e.title,
    subtitle: e.subtitle,
    dateLabel: e.dateLabel,
    tone: e.tone,
    memberCount: e.members.length,
    messageCount: e.messages.length,
    historySpanMinutes: Math.round((last - first) / 60_000),
    iconSrc: e.icon?.src,
    preview: previewOf(e),
  });
  console.log(`✓ ${file} (${e.messages.length} messages)`);
}

if (failed) {
  console.error("\nEvent validation failed. Fix the events above before building.");
  process.exit(1);
}

summaries.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
const index: EventSummary[] = summaries.map(({ order: _order, ...s }) => s);
writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2) + "\n");
console.log(`Wrote index.json with ${index.length} events.`);
