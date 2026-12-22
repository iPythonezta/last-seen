// The admin dashboard's data. Only for the owner: username and password come from the
// environment variables ADMIN_USER and ADMIN_PASSWORD (never from the repo). A successful
// login sets a signed, HttpOnly cookie for 7 days; failed logins are limited per address.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { redis, dayOf, hourOf } from "./_store.js";

const USER = process.env.ADMIN_USER ?? "";
const PASS = process.env.ADMIN_PASSWORD ?? "";
const SECRET = process.env.ADMIN_SECRET || createHash("sha256").update(`wasapp-admin:${USER}:${PASS}`).digest("hex");
const COOKIE = "wa_admin";
const WEEK = 7 * 86400;
const MAX_TRIES = 8; // per address per 15 minutes

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...extra },
  });
}

const sha = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));
const sign = (exp: number) => createHmac("sha256", SECRET).update(`admin|${exp}`).digest("hex");

export function makeToken(now = Date.now()) {
  const exp = Math.floor(now / 1000) + WEEK;
  return `${exp}.${sign(exp)}`;
}

export function validToken(token: string | undefined, now = Date.now()) {
  if (!token || !USER || !PASS) return false;
  const [exp, mac] = token.split(".");
  if (!exp || !mac || Number(exp) * 1000 < now) return false;
  return same(mac, sign(Number(exp)));
}

function cookieOf(req: Request) {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m?.[1];
}

const setCookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export async function POST(req: Request) {
  if (!USER || !PASS) return json({ error: "not-configured" }, 503);
  let b: { action?: unknown; user?: unknown; pass?: unknown };
  try {
    b = await req.json();
  } catch {
    return json({ error: "bad request" }, 400);
  }
  if (b.action === "logout") return json({ ok: true }, 200, { "Set-Cookie": setCookie("", 0) });

  const ip = (req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown").split(",")[0].trim();
  const key = `a:login:${Math.floor(Date.now() / 900000)}:${ip}`;
  const [tries] = await redis([["INCR", key], ["EXPIRE", key, 960]]).catch(() => [0]);
  if (Number(tries) > MAX_TRIES) return json({ error: "too-many" }, 429);

  if (!same(String(b.user ?? ""), USER) || !same(String(b.pass ?? ""), PASS)) {
    return json({ error: "wrong" }, 401);
  }
  return json({ ok: true }, 200, { "Set-Cookie": setCookie(makeToken(), WEEK) });
}

// ---------- stats ----------

const sumHash = (rows: unknown[]) => {
  const out: Record<string, number> = {};
  for (const r of rows) {
    const a = Array.isArray(r) ? r : [];
    for (let i = 0; i < a.length; i += 2) out[String(a[i])] = (out[String(a[i])] ?? 0) + Number(a[i + 1]);
  }
  return out;
};

export async function GET(req: Request) {
  if (!validToken(cookieOf(req))) return json({ error: "login" }, 401);
  const range = new URL(req.url).searchParams.get("range");
  const days = range === "30d" ? 30 : range === "7d" ? 7 : 2; // 24 h uses hourly totals; breakdowns use the last 2 days
  const now = new Date();
  const dayKeys = Array.from({ length: days }, (_, i) => dayOf(new Date(now.getTime() - (days - 1 - i) * 86400000)));
  const hourKeys = Array.from({ length: 24 }, (_, i) => hourOf(new Date(now.getTime() - (23 - i) * 3600000)));

  const per = (prefix: string, ks: string[]) => ks.map((k) => ["GET", `${prefix}${k}`]);
  const cmds: (string | number)[][] = [
    ...per("a:pv:d:", dayKeys),
    ...dayKeys.map((k) => ["PFCOUNT", `a:uv:d:${k}`]),
    ...per("a:pv:h:", hourKeys),
    ...hourKeys.map((k) => ["PFCOUNT", `a:uv:h:${k}`]),
    ["PFCOUNT", ...dayKeys.map((k) => `a:uv:d:${k}`)],
    ["PFCOUNT", ...hourKeys.map((k) => `a:uv:h:${k}`)],
  ];
  const hashes = ["path", "dev", "cty", "ref", "ev", "hist", "model"];
  for (const h of hashes) for (const k of dayKeys) cmds.push(["HGETALL", `a:${h}:d:${k}`]);

  let r: unknown[];
  try {
    r = await redis(cmds);
  } catch (e) {
    return json({ error: "store", detail: (e as Error).message }, 503);
  }
  const n = (x: unknown) => Number(x ?? 0) || 0;
  let i = 0;
  const take = (len: number) => r.slice(i, (i += len));
  const dayPv = take(days).map(n);
  const dayUv = take(days).map(n);
  const hourPv = take(24).map(n);
  const hourUv = take(24).map(n);
  const [uvDays, uv24] = take(2).map(n);
  const breakdown: Record<string, Record<string, number>> = {};
  for (const h of hashes) breakdown[h] = sumHash(take(days));

  const is24 = days === 2;
  return json({
    range: is24 ? "24h" : `${days}d`,
    visitors: is24 ? uv24 : uvDays,
    pageViews: is24 ? hourPv.reduce((a, b) => a + b, 0) : dayPv.reduce((a, b) => a + b, 0),
    series: is24
      ? hourKeys.map((k, j) => ({ t: `${k}:00:00Z`, visitors: hourUv[j], pageViews: hourPv[j] }))
      : dayKeys.map((k, j) => ({ t: `${k}T00:00:00Z`, visitors: dayUv[j], pageViews: dayPv[j] })),
    ...breakdown,
    breakdownDays: dayKeys,
  });
}
