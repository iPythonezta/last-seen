// Shared storage for the server functions: Upstash Redis over REST, or memory when it is not configured
// (local tests). Files starting with "_" are not deployed as their own endpoints.
// Keys come only from environment variables: KV_REST_API_URL/TOKEN (or UPSTASH_REDIS_REST_URL/TOKEN).

export const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
export const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

type Value = string | Map<string, number> | Set<string>;
const memory = new Map<string, { v: Value; exp: number }>();

export async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  if (REDIS_URL && REDIS_TOKEN) {
    const r = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) throw new Error(`redis ${r.status}`);
    return ((await r.json()) as { result: unknown }[]).map((x) => x.result);
  }
  const now = Date.now();
  const live = (k: string) => {
    const cur = memory.get(k);
    return cur && cur.exp > now ? cur : undefined;
  };
  return commands.map(([cmd, key, a, b, c, ...rest]) => {
    const k = String(key);
    const cur = live(k);
    switch (cmd) {
      case "INCR":
      case "DECR": {
        const v = Number(typeof cur?.v === "string" ? cur.v : 0) + (cmd === "INCR" ? 1 : -1);
        memory.set(k, { v: String(v), exp: cur?.exp ?? now + 86400_000 });
        return v;
      }
      case "EXPIRE":
        if (cur) cur.exp = now + Number(a) * 1000;
        return 1;
      case "GET":
        return typeof cur?.v === "string" ? cur.v : null;
      case "SET":
        memory.set(k, { v: String(a), exp: now + Number(b === "EX" ? c : 86400) * 1000 });
        return "OK";
      case "HINCRBY": {
        const h = cur?.v instanceof Map ? cur.v : new Map<string, number>();
        h.set(String(a), (h.get(String(a)) ?? 0) + Number(b));
        memory.set(k, { v: h, exp: cur?.exp ?? now + 86400_000 });
        return h.get(String(a));
      }
      case "HGETALL":
        return cur?.v instanceof Map ? [...cur.v].flatMap(([f, n]) => [f, String(n)]) : [];
      case "PFADD": {
        const s = cur?.v instanceof Set ? cur.v : new Set<string>();
        const before = s.size;
        for (const x of [a, b, c, ...rest].filter((x) => x !== undefined)) s.add(String(x));
        memory.set(k, { v: s, exp: cur?.exp ?? now + 86400_000 });
        return s.size > before ? 1 : 0;
      }
      case "PFCOUNT": {
        const all = new Set<string>();
        for (const kk of [key, a, b, c, ...rest].filter((x) => x !== undefined)) {
          const v = live(String(kk))?.v;
          if (v instanceof Set) v.forEach((x) => all.add(x));
        }
        return all.size;
      }
      default:
        return null;
    }
  });
}

/** UTC day ("2026-12-22") and hour ("2026-12-22T14") bucket names. */
export const dayOf = (d = new Date()) => d.toISOString().slice(0, 10);
export const hourOf = (d = new Date()) => d.toISOString().slice(0, 13);

const KEEP_DAYS = 100;

/** Count one thing in a daily hash, e.g. tally("hist", "answered"). Never throws: stats must not break the app. */
export function tally(name: string, field: string) {
  const key = `a:${name}:d:${dayOf()}`;
  return redis([["HINCRBY", key, field.slice(0, 80), 1], ["EXPIRE", key, KEEP_DAYS * 86400]]).catch(() => {});
}
