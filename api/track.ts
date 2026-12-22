// Anonymous usage counts for the admin dashboard. No cookies, no IP addresses stored:
// a visitor is a random id the browser keeps, counted in HyperLogLogs (unique counts only).
// IPs listed in ADMIN_EXCLUDE_IPS (comma separated) are not counted.
import { redis, dayOf, hourOf } from "./_store.js";

const EVENTS = new Set(["pv", "new", "finish", "share", "source", "mode-live", "mode-catchup", "mode-highlights", "mode-all"]);
const DAY_TTL = 100 * 86400;
const HOUR_TTL = 8 * 86400;
const EXCLUDE = new Set((process.env.ADMIN_EXCLUDE_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean));

const ok = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "").split(",")[0].trim();
  if (EXCLUDE.has(ip)) return ok();
  let b: { e?: unknown; p?: unknown; v?: unknown; r?: unknown };
  try {
    b = JSON.parse(await req.text());
  } catch {
    return ok();
  }
  const e = String(b.e ?? "");
  const v = String(b.v ?? "");
  const p = String(b.p ?? "/");
  if (!EVENTS.has(e) || !/^[a-z0-9]{12,40}$/.test(v) || !/^\/[a-z0-9/-]{0,80}$/.test(p)) return ok();
  const ref = typeof b.r === "string" && /^[a-z0-9.-]{3,80}$/.test(b.r) ? b.r : "";

  const day = dayOf();
  const hour = hourOf();
  // A crude flood guard: at most 120 events a minute from one address.
  const flood = `a:rl:${Math.floor(Date.now() / 60000)}:${ip || v}`;
  try {
    const [n] = await redis([["INCR", flood], ["EXPIRE", flood, 90]]);
    if (Number(n) > 120) return ok();

    const cmds: (string | number)[][] = [
      ["PFADD", `a:uv:d:${day}`, v], ["EXPIRE", `a:uv:d:${day}`, DAY_TTL],
      ["PFADD", `a:uv:h:${hour}`, v], ["EXPIRE", `a:uv:h:${hour}`, HOUR_TTL],
      ["HINCRBY", `a:ev:d:${day}`, e, 1], ["EXPIRE", `a:ev:d:${day}`, DAY_TTL],
    ];
    if (e === "pv") {
      const ua = req.headers.get("user-agent") ?? "";
      const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? "Phone or tablet" : "Desktop";
      const country = (req.headers.get("x-vercel-ip-country") ?? "").toUpperCase() || "Unknown";
      cmds.push(
        ["INCR", `a:pv:d:${day}`], ["EXPIRE", `a:pv:d:${day}`, DAY_TTL],
        ["INCR", `a:pv:h:${hour}`], ["EXPIRE", `a:pv:h:${hour}`, HOUR_TTL],
        ["HINCRBY", `a:path:d:${day}`, p, 1], ["EXPIRE", `a:path:d:${day}`, DAY_TTL],
        ["HINCRBY", `a:dev:d:${day}`, device, 1], ["EXPIRE", `a:dev:d:${day}`, DAY_TTL],
        ["HINCRBY", `a:cty:d:${day}`, country, 1], ["EXPIRE", `a:cty:d:${day}`, DAY_TTL],
      );
      if (ref) cmds.push(["HINCRBY", `a:ref:d:${day}`, ref, 1], ["EXPIRE", `a:ref:d:${day}`, DAY_TTL]);
    }
    await redis(cmds);
  } catch {
    /* stats never break anything */
  }
  return ok();
}
