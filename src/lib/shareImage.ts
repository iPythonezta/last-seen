import { track } from "./analytics";
import type { HistoryEvent, Member, Message } from "../engine/types";
import { NARRATOR } from "../engine/types";
import { dayKey, formatDate, formatTime } from "../engine/clocks";
import { wallpaperOn } from "./wallpaper";

// A 4:5 portrait card (fits Instagram, WhatsApp status and X) drawn like a screenshot of the chat,
// in the app's light theme and brand green.
const W = 1080;
const H = 1350;
const BRAND_LIGHT = "#D9FDD3";
// The card follows the reader's theme, using the same colours as the app (src/styles.css).
const LIGHT = {
  frame: "#128C7E", head: "#ffffff", line: "#e9edef", ink: "#111b21", meta: "#667781", wall: "#efeae2",
  doodle: "rgba(84,101,111,0.07)", veil: "rgba(239,234,226,0.74)", in: "#ffffff", out: "#d9fdd3",
  notice: "#ffeecd", noticeInk: "#54656f", pill: "#ffffff", tick: "#53bdeb",
  sender: ["#1b6ae0", "#c4357d", "#12866b", "#b5520f", "#7b3ec9", "#b8302a"],
};
const DARK: typeof LIGHT = {
  frame: "#0b2e28", head: "#202c33", line: "#222d34", ink: "#e9edef", meta: "#8696a0", wall: "#0b141a",
  doodle: "rgba(255,255,255,0.045)", veil: "rgba(11,20,26,0.8)", in: "#202c33", out: "#005c4b",
  notice: "#182229", noticeInk: "#ffd279", pill: "#182229", tick: "#53bdeb",
  sender: ["#53a6fd", "#ff72a1", "#06cf9c", "#ffbc38", "#a791ff", "#ff7b72"],
};
let C = LIGHT;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + " …";
    return kept;
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Draws an image cropped to fill a circle (or rounded square). */
function drawRound(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, size: number, radius = size / 2) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x, y, size, size);
  ctx.restore();
}

function initials(m: Member): string {
  return m.initials ?? m.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

/** Candidate lines for the card: the event's key moments (or its highlights), preferring short ones. */
function momentsOf(event: HistoryEvent): Message[] {
  const byId = new Map(event.messages.map((m) => [m.id, m]));
  const keys = (event.keyMoments ?? []).map((id) => byId.get(id)).filter((m): m is Message => !!m?.text);
  const picked = keys.length ? keys : event.messages.filter((m) => m.highlight && m.text);
  // People's own words make the card; narrator lines only if there aren't enough of those.
  const words = picked.filter((m) => m.from !== NARRATOR);
  const all = words.length >= 3 ? words : picked;
  const short = all.filter((m) => m.text!.length <= 150);
  return short.length >= 3 ? short : all;
}

/** `count` items spread evenly from first to last, in order. */
function spread<T>(items: T[], count: number): T[] {
  if (count >= items.length) return items;
  if (count === 1) return [items[items.length - 1]];
  return Array.from({ length: count }, (_, i) => items[Math.round((i * (items.length - 1)) / (count - 1))]);
}

type Block = { h: number; draw: (y: number) => void };

/** A message as it reads in the card: photos without a caption become a short text line. */
function asCardLine(m: Message): Message {
  return m.text ? m : { ...m, text: `Photo: ${m.media?.caption ?? m.media?.alt ?? ""}` };
}

/**
 * Draws a chat screenshot and returns a PNG blob. With no `chosen` messages it shows the event's
 * key moments on a fixed 4:5 card; with `chosen` (a reader's selection) it shows exactly those,
 * and the card grows taller to fit them.
 */
export async function renderShareImage(event: HistoryEvent, chosen?: Message[]): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  C = document.documentElement.dataset.theme === "dark" ? DARK : LIGHT;
  const wallSrc = wallpaperOn() ? event.wallpaper?.src : undefined;
  const picked = chosen?.map(asCardLine);
  const lineCap = picked ? 3 : 1; // a reader's own selection shows messages in full (within reason)
  const clock = event.clocks[0];
  const members = new Map(event.members.map((m, i) => [m.id, { m, color: C.sender[i % C.sender.length] }]));
  const pov = new Set(event.pov ?? []);

  const avatarSrcs = new Set<string>();
  for (const msg of picked ?? momentsOf(event)) {
    const src = members.get(msg.from)?.m.avatar?.src;
    if (src) avatarSrcs.add(src);
  }
  const [logo, icon, wallImg, ...avatarImgs] = await Promise.all([
    loadImage("/favicon.svg"),
    event.icon ? loadImage(event.icon.src) : Promise.resolve(null),
    wallSrc ? loadImage(wallSrc) : Promise.resolve(null),
    ...[...avatarSrcs].map(loadImage),
  ]);
  const avatars = new Map([...avatarSrcs].map((src, i) => [src, avatarImgs[i]]));

  // ---- Messages: as many key moments as fit, spread across the story ----
  const cx = 56, cy = 166, cw = W - 112, headH = 124;
  let ch = 1010;
  const padX = 28, avatarSize = 56, bubbleMax = cw - padX * 2 - avatarSize - 90;
  const top = cy + headH + 12;
  let blocks: Block[] = [];
  if (picked) {
    blocks = layout(picked);
    const need = blocks.reduce((sum, b) => sum + b.h, 0) + 12 + 24;
    ch = Math.min(Math.max(ch, headH + need), 4200);
    canvas.height = cy + ch + (H - 166 - 1010);
  } else {
    const candidates = momentsOf(event);
    for (let n = Math.min(6, candidates.length); n >= 1; n--) {
      blocks = layout(spread(candidates, n));
      if (blocks.reduce((sum, b) => sum + b.h, 0) <= ch - headH - 36) break;
    }
  }
  const bottom = cy + ch - 24;
  const CH = canvas.height;
  function layout(moments: Message[]): Block[] {
  const blocks: Block[] = [];
  let lastDay = "";
  for (const msg of moments) {
    const day = dayKey(msg.t);
    if (day !== lastDay) {
      lastDay = day;
      const label = formatDate(msg.t, clock);
      blocks.push({
        h: 64,
        draw: (y) => {
          ctx.font = `500 22px ${FONT}`;
          const w = ctx.measureText(label).width + 36;
          ctx.fillStyle = C.pill;
          ctx.beginPath();
          ctx.roundRect(cx + (cw - w) / 2, y + 12, w, 40, 12);
          ctx.fill();
          ctx.fillStyle = C.noticeInk;
          ctx.textAlign = "center";
          ctx.fillText(label, cx + cw / 2, y + 40);
          ctx.textAlign = "left";
        },
      });
    }
    const time = formatTime(msg.t, clock, msg.approx);

    if (msg.from === NARRATOR || msg.type === "note") {
      const label = msg.from === NARRATOR ? "NARRATOR" : `${members.get(msg.from)?.m.name ?? ""} log`.toUpperCase();
      ctx.font = msg.type === "note" ? `400 26px ${MONO}` : `400 27px ${FONT}`;
      const lines = wrap(ctx, msg.text!, cw - 180, 4 * lineCap);
      const h = 58 + lines.length * 36 + 18;
      blocks.push({
        h: h + 16,
        draw: (y) => {
          const w = cw - 120;
          ctx.fillStyle = msg.type === "note" ? C.in : C.notice;
          ctx.beginPath();
          ctx.roundRect(cx + 60, y + 8, w, h, 16);
          ctx.fill();
          ctx.textAlign = "center";
          ctx.fillStyle = C.meta;
          ctx.font = `700 19px ${FONT}`;
          ctx.fillText(label, cx + cw / 2, y + 46);
          ctx.fillStyle = msg.type === "note" ? C.ink : C.noticeInk;
          ctx.font = msg.type === "note" ? `400 26px ${MONO}` : `400 27px ${FONT}`;
          lines.forEach((l, i) => ctx.fillText(l, cx + cw / 2, y + 86 + i * 36));
          ctx.textAlign = "left";
        },
      });
      continue;
    }

    const who = members.get(msg.from);
    const mine = pov.has(msg.from);
    ctx.font = `400 31px ${FONT}`;
    const lines = wrap(ctx, msg.text!, bubbleMax - 44, 6 * lineCap);
    const nameH = mine ? 0 : 38;
    const textW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.font = `600 24px ${FONT}`;
    const nameW = mine || !who ? 0 : ctx.measureText(who.m.name).width;
    const bw = Math.min(bubbleMax, Math.max(textW, nameW, 180) + 44);
    const bh = 22 + nameH + lines.length * 42 + 40;
    blocks.push({
      h: bh + 14,
      draw: (y) => {
        const bx = mine ? cx + cw - padX - bw : cx + padX + avatarSize + 14;
        if (!mine && who) {
          const img = who.m.avatar ? avatars.get(who.m.avatar.src) : null;
          if (img) drawRound(ctx, img, cx + padX, y, avatarSize);
          else {
            ctx.fillStyle = who.color;
            ctx.beginPath();
            ctx.arc(cx + padX + avatarSize / 2, y + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.font = `600 20px ${FONT}`;
            ctx.textAlign = "center";
            ctx.fillText(initials(who.m), cx + padX + avatarSize / 2, y + avatarSize / 2 + 7);
            ctx.textAlign = "left";
          }
        }
        ctx.save();
        ctx.shadowColor = "rgba(11,20,26,0.13)";
        ctx.shadowOffsetY = 2;
        ctx.shadowBlur = 2;
        ctx.fillStyle = mine ? C.out : C.in;
        ctx.beginPath();
        ctx.roundRect(bx, y, bw, bh, 18);
        ctx.fill();
        // Tail
        ctx.beginPath();
        if (mine) {
          ctx.moveTo(bx + bw - 14, y);
          ctx.lineTo(bx + bw + 14, y);
          ctx.lineTo(bx + bw - 2, y + 20);
        } else {
          ctx.moveTo(bx + 14, y);
          ctx.lineTo(bx - 14, y);
          ctx.lineTo(bx + 2, y + 20);
        }
        ctx.fill();
        ctx.restore();
        let ty = y + 22;
        if (!mine && who) {
          ctx.fillStyle = who.color;
          ctx.font = `600 24px ${FONT}`;
          ctx.fillText(who.m.name, bx + 22, ty + 22);
          ty += nameH;
        }
        ctx.fillStyle = C.ink;
        ctx.font = `400 31px ${FONT}`;
        lines.forEach((l, i) => ctx.fillText(l, bx + 22, ty + 30 + i * 42));
        ctx.fillStyle = C.meta;
        ctx.font = `400 20px ${FONT}`;
        ctx.textAlign = "right";
        ctx.fillText(time, bx + bw - (mine ? 52 : 18), y + bh - 14);
        ctx.textAlign = "left";
        if (mine) {
          // Double tick
          ctx.strokeStyle = C.tick;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          for (const dx of [0, 8]) {
            ctx.beginPath();
            ctx.moveTo(bx + bw - 44 + dx, y + bh - 22);
            ctx.lineTo(bx + bw - 39 + dx, y + bh - 17);
            ctx.lineTo(bx + bw - 30 + dx, y + bh - 28);
            ctx.stroke();
          }
        }
      },
    });
  }

  return blocks;
  }

  // ---- Brand frame ----
  ctx.fillStyle = C.frame;
  ctx.fillRect(0, 0, W, CH);
  if (logo) ctx.drawImage(logo, 64, 44, 76, 76);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText("WasApp", 160, 92);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText("History, replayed as a group chat", 160, 128);

  // ---- Chat card ----
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = C.wall;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 36);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 36);
  ctx.clip();
  if (wallImg) {
    // The chat's own wallpaper, as the reader sees it: photo to cover, under the wall-coloured veil.
    const wx = cx, wy = cy + headH, ww = cw, wh = ch - headH;
    const scale = Math.max(ww / wallImg.naturalWidth, wh / wallImg.naturalHeight);
    const iw = wallImg.naturalWidth * scale, ih = wallImg.naturalHeight * scale;
    if (event.tone === "tragic") ctx.filter = "grayscale(1)";
    ctx.drawImage(wallImg, wx + (ww - iw) / 2, wy + (wh - ih) / 2, iw, ih);
    ctx.filter = "none";
    ctx.fillStyle = C.veil;
    ctx.fillRect(wx, wy, ww, wh);
  } else {
    // Wallpaper dots
    ctx.fillStyle = C.doodle;
    for (let yy = cy + headH + 18; yy < cy + ch; yy += 44) {
      for (let xx = cx + ((yy / 44) % 2 ? 22 : 0) + 12; xx < cx + cw; xx += 44) {
        ctx.beginPath();
        ctx.arc(xx, yy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Header
  ctx.fillStyle = C.head;
  ctx.fillRect(cx, cy, cw, headH);
  ctx.fillStyle = C.line;
  ctx.fillRect(cx, cy + headH - 2, cw, 2);
  const iconSize = 80;
  if (icon) drawRound(ctx, icon, cx + 32, cy + (headH - iconSize) / 2, iconSize);
  ctx.fillStyle = C.ink;
  ctx.font = `600 38px ${FONT}`;
  const titleX = cx + 32 + iconSize + 24;
  ctx.fillText(wrap(ctx, event.title, cw - (titleX - cx) - 32, 1)[0], titleX, cy + 56);
  ctx.fillStyle = C.meta;
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText(`${event.dateLabel} · ${event.members.length} members`, titleX, cy + 94);

  // Draw what fits (the loop above normally makes it all fit); drop a trailing date pill.
  const kept: Block[] = [];
  let used = 0;
  for (const b of blocks) {
    if (top + used + b.h > bottom) break;
    kept.push(b);
    used += b.h;
  }
  if (kept.length > 1 && kept[kept.length - 1].h === 64) kept.pop();
  let y = top;
  for (const b of kept) {
    b.draw(y);
    y += b.h;
  }
  ctx.restore();

  // ---- Footer ----
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  ctx.font = `400 26px ${FONT}`;
  // Two lines, both left-aligned: a right-aligned link ran into the second line on long slugs.
  ctx.fillText("Every word is from the original record. Tap a message for its source:", 64, CH - 104, W - 128);
  ctx.fillStyle = BRAND_LIGHT;
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(`${location.host}/e/${event.slug}`, 64, CH - 64, W - 128);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}

/** The chosen messages as plain text, with who said them, when, their sources and a link back. */
export function messagesAsText(event: HistoryEvent, msgs: Message[]): string {
  const names = new Map(event.members.map((m) => [m.id, m.name]));
  const clock = event.clocks[0];
  const lines = msgs.map(asCardLine).map((m) =>
    m.from === NARRATOR
      ? `[Narrator] ${m.text}`
      : `${names.get(m.from) ?? m.from}, ${formatDate(m.t, clock)} ${formatTime(m.t, clock, m.approx)}:\n“${m.text}”`,
  );
  const sources = [...new Set(msgs.filter((m) => m.source).map((m) => `${m.source!.title}${m.source!.ref ? `, ${m.source!.ref}` : ""}`))];
  return [
    lines.join("\n\n"),
    sources.length ? `Source${sources.length > 1 ? "s" : ""}: ${sources.join("; ")}` : "",
    `${event.title}, on WasApp: ${location.origin}/e/${event.slug}`,
  ].filter(Boolean).join("\n\n");
}

/** Shares through the native sheet when possible, otherwise downloads the PNG. */
export async function shareEvent(event: HistoryEvent, chosen?: Message[]): Promise<"shared" | "downloaded"> {
  track("share");
  const blob = await renderShareImage(event, chosen);
  const file = new File([blob], `wasapp-${event.slug}${chosen ? "-messages" : ""}.png`, { type: "image/png" });
  const url = `${location.origin}/e/${event.slug}`;
  const text = chosen ? messagesAsText(event, chosen) : `${event.title}: told in the words of the people who were there. ${url}`;
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: event.title, text });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "shared";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "downloaded";
}
