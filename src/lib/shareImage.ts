import type { HistoryEvent } from "../engine/types";
import { NARRATOR } from "../engine/types";

const W = 1080;
const H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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
  return lines;
}

/** Draws the event's key moments as a portrait card and returns a PNG blob. */
export async function renderShareImage(event: HistoryEvent): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const serif = css.getPropertyValue("--font-serif") || "Georgia, serif";
  const sans = css.getPropertyValue("--font-sans") || "system-ui, sans-serif";

  ctx.fillStyle = "#16140f";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#c9a96a";
  ctx.font = `600 30px ${sans}`;
  ctx.fillText("LAST SEEN", 80, 110);
  ctx.fillStyle = "#f1e9d8";
  ctx.font = `600 68px ${serif}`;
  let y = 200;
  for (const l of wrap(ctx, event.title, W - 160)) {
    ctx.fillText(l, 80, y);
    y += 78;
  }
  ctx.fillStyle = "#a59a85";
  ctx.font = `400 32px ${sans}`;
  ctx.fillText(event.dateLabel, 80, y + 6);
  y += 80;

  const members = new Map(event.members.map((m) => [m.id, m]));
  const byId = new Map(event.messages.map((m) => [m.id, m]));
  const moments = (event.keyMoments?.map((id) => byId.get(id)).filter((m) => m !== undefined) ??
    event.messages.filter((m) => m.highlight && m.from !== NARRATOR && m.text)).slice(0, 4);
  for (const m of moments) {
    if (y > H - 260) break;
    ctx.font = `500 40px ${serif}`;
    const lines = wrap(ctx, `“${m.text}”`, W - 220).slice(0, 4);
    const boxH = lines.length * 52 + 90;
    ctx.fillStyle = "#24211a";
    ctx.beginPath();
    ctx.roundRect(80, y, W - 160, boxH, 28);
    ctx.fill();
    ctx.fillStyle = "#c9a96a";
    ctx.font = `600 28px ${sans}`;
    ctx.fillText(members.get(m.from)?.name ?? "", 110, y + 50);
    ctx.fillStyle = "#f1e9d8";
    ctx.font = `500 40px ${serif}`;
    lines.forEach((l, i) => ctx.fillText(l, 110, y + 104 + i * 52));
    y += boxH + 28;
  }

  ctx.fillStyle = "#a59a85";
  ctx.font = `400 28px ${sans}`;
  ctx.fillText("Every word from the original record.", 80, H - 90);
  ctx.fillText(location.host + "/e/" + event.slug, 80, H - 50);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}

/** Shares through the native sheet when possible, otherwise downloads the PNG. */
export async function shareEvent(event: HistoryEvent): Promise<"shared" | "downloaded"> {
  const blob = await renderShareImage(event);
  const file = new File([blob], `last-seen-${event.slug}.png`, { type: "image/png" });
  const url = `${location.origin}/e/${event.slug}`;
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: event.title, text: `${event.title}: told in the words of the people who were there. ${url}` });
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
