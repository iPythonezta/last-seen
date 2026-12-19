// Compiles stories/<slug>/ (meta.json + story.txt) into data/events/<slug>.json.
// The story format is documented in docs/STORY_FORMAT.md. Run with no argument to build every story.
//   npm run stories            build all
//   npm run stories -- <slug>  build one
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { HistoryEvent, Media, Member, Message, MessageType, Source } from "../src/engine/types";
import { NARRATOR } from "../src/engine/types";

const ROOT = join(import.meta.dirname, "..");
const STORIES = join(ROOT, "stories");

interface Credit { title: string; license: string; credit: string; page: string }
type MediaRef = string; // "file.jpg | alt text"
interface MemberMeta extends Omit<Member, "avatar"> { avatar?: MediaRef }
interface Meta extends Omit<HistoryEvent, "messages" | "members" | "icon" | "wallpaper" | "viewer" | "keyMoments"> {
  order?: number;
  /** Folder under public/media holding the files and their credits.json. Defaults to the slug. */
  mediaDir?: string;
  icon?: MediaRef;
  /** Default chat background photo, softened behind the messages. */
  wallpaper?: MediaRef;
  members: MemberMeta[];
  viewer?: { name: string; detail: string; avatar?: MediaRef };
  /** Short names for sources, used in story.txt as "src: key | where in the source". */
  refs: Record<string, { title: string; url: string }>;
}

class StoryError extends Error {}

export function compileStory(slug: string): HistoryEvent & { order?: number } {
  const dir = join(STORIES, slug);
  const meta: Meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const mediaDir = meta.mediaDir ?? slug;
  const creditsFile = join(ROOT, "public", "media", mediaDir, "credits.json");
  const credits: Record<string, Credit> = existsSync(creditsFile) ? JSON.parse(readFileSync(creditsFile, "utf8")) : {};

  const media = (ref: MediaRef, caption?: string): Media => {
    const [file, alt = ""] = ref.split("|").map((s) => s.trim());
    const c = credits[file];
    if (!c) throw new StoryError(`${slug}: no credit for media "${file}" in public/media/${mediaDir}/credits.json`);
    if (!existsSync(join(ROOT, "public", "media", mediaDir, file))) throw new StoryError(`${slug}: missing file public/media/${mediaDir}/${file}`);
    return { src: `/media/${mediaDir}/${file}`, alt: alt || caption || file, caption, credit: c.credit, license: c.license, sourceUrl: c.page };
  };

  const messages: Message[] = [];
  const keyMoments: string[] = [];
  const ids = new Set<string>();
  const lines = readFileSync(join(dir, "story.txt"), "utf8").split(/\r?\n/);

  interface Block { header: string; line: number; fields: [string, string][] }
  let cur: Block | null = null as Block | null;
  const blocks: Block[] = [];
  lines.forEach((raw, i) => {
    if (/^\s*#/.test(raw)) return;
    if (raw.startsWith("==")) {
      cur = { header: raw.slice(2).trim(), line: i + 1, fields: [] };
      blocks.push(cur);
      return;
    }
    if (!raw.trim()) return;
    if (!cur) throw new StoryError(`${slug}/story.txt:${i + 1}: text before the first "==" header`);
    if (/^\s{2,}/.test(raw) && cur.fields.length) {
      // Continuation of the previous field.
      const last = cur.fields[cur.fields.length - 1];
      last[1] += " " + raw.trim();
      return;
    }
    const m = raw.match(/^(\w+):\s?(.*)$/);
    if (!m) throw new StoryError(`${slug}/story.txt:${i + 1}: expected "key: value"`);
    cur.fields.push([m[1], m[2].trim()]);
  });

  for (const b of blocks) {
    const at = `${slug}/story.txt:${b.line}`;
    // Dates BC are written "326 BC-05-01" and stored as ISO expanded years (326 BC = astronomical -325).
    const hm = b.header.match(/^(\d{4}|\d{1,4} BC)(-\d{2}-\d{2})[ T](\d{1,2}:\d{2}(?::\d{2})?)\s*(.*)$/);
    if (!hm) throw new StoryError(`${at}: header must be "== YYYY-MM-DD HH:MM[:SS] [~] [*] [key]" (or "326 BC-MM-DD ...")`);
    const [, year, monthDay, time, flagStr] = hm;
    const bc = year.endsWith(" BC");
    const date = bc ? `-${String(parseInt(year) - 1).padStart(6, "0")}${monthDay}` : year + monthDay;
    const flags = flagStr.split(/\s+/).filter(Boolean);
    for (const f of flags) if (!["~", "*", "key"].includes(f)) throw new StoryError(`${at}: unknown flag "${f}"`);
    const [h, mi, s = "00"] = time.split(":");
    const t = `${date}T${h.padStart(2, "0")}:${mi}:${s}`;

    const get = (k: string) => b.fields.find(([key]) => key === k)?.[1];
    const all = (k: string) => b.fields.filter(([key]) => key === k).map(([, v]) => v);
    const known = new Set(["from", "text", "original", "fix", "plain", "src", "type", "image", "audio", "caption"]);
    for (const [k] of b.fields) if (!known.has(k)) throw new StoryError(`${at}: unknown field "${k}"`);

    const from = get("from");
    if (!from) throw new StoryError(`${at}: missing "from"`);
    const image = get("image");
    const type = (get("type") ?? (image ? "image" : "text")) as MessageType;

    let source: Source | undefined;
    const src = get("src");
    if (src) {
      const [key, ref = ""] = src.split("|").map((x) => x.trim());
      const r = meta.refs[key];
      if (!r) throw new StoryError(`${at}: unknown source "${key}" (add it to refs in meta.json)`);
      source = { title: r.title, ref, url: r.url };
    }

    const stamp = bc ? `bc${parseInt(year)}${monthDay}T${t.slice(-8, -3)}` : t.slice(0, 16);
    const base = `${stamp.replace(/[-:T]/g, "")}-${from}`;
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);

    const fixes = all("fix").map((f) => {
      const parts = f.split("->").map((x) => x.trim());
      if (parts.length !== 2) throw new StoryError(`${at}: fix must be "wrong -> right"`);
      return parts as [string, string];
    });

    const msg: Message = { id, t, approx: flags.includes("~"), from, type };
    const text = get("text");
    if (text) msg.text = text;
    const original = get("original");
    if (original) msg.original = original;
    if (fixes.length) msg.fixes = fixes;
    const plain = get("plain");
    if (plain) msg.plain = plain;
    if (flags.includes("*") || flags.includes("key")) msg.highlight = true;
    if (source) msg.source = source;
    if (image) msg.media = media(image, get("caption"));
    if (flags.includes("key")) keyMoments.push(id);
    messages.push(msg);
  }

  const { refs: _refs, mediaDir: _md, icon, wallpaper, members, viewer, ...rest } = meta;
  return {
    ...rest,
    icon: icon ? media(icon) : undefined,
    wallpaper: wallpaper ? media(wallpaper) : undefined,
    members: members.map((m) => ({ ...m, avatar: m.avatar ? media(m.avatar) : undefined })),
    viewer: viewer ? { ...viewer, avatar: viewer.avatar ? media(viewer.avatar) : undefined } : undefined,
    keyMoments: keyMoments.length ? keyMoments : undefined,
    messages,
  };
}

if (process.argv[1]?.endsWith("build-story.ts")) {
  const only = process.argv[2];
  const slugs = only ? [only] : readdirSync(STORIES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  let failed = false;
  for (const slug of slugs) {
    try {
      const e = compileStory(slug);
      writeFileSync(join(ROOT, "data", "events", `${slug}.json`), JSON.stringify(e, null, 1) + "\n");
      console.log(`✓ stories/${slug} → data/events/${slug}.json (${e.messages.length} messages)`);
    } catch (err) {
      failed = true;
      console.error(`✗ ${err instanceof StoryError ? err.message : (err as Error).stack}`);
    }
  }
  if (failed) process.exit(1);
}
void NARRATOR;
