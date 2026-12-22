import { describe, expect, it, beforeAll } from "vitest";

// Test-only credentials, set before the modules read them.
process.env.ADMIN_USER = "test-owner";
process.env.ADMIN_PASSWORD = "test-password-123";
delete process.env.KV_REST_API_URL;
delete process.env.UPSTASH_REDIS_REST_URL;

let admin: typeof import("./admin");
let track: typeof import("./track");

beforeAll(async () => {
  admin = await import("./admin");
  track = await import("./track");
});

const post = (body: unknown, ip = "203.0.113.9") =>
  new Request("https://x.test/api/admin", { method: "POST", body: JSON.stringify(body), headers: { "x-forwarded-for": ip } });

describe("admin", () => {
  it("refuses wrong credentials and stats without a session", async () => {
    expect((await admin.POST(post({ action: "login", user: "test-owner", pass: "nope" }))).status).toBe(401);
    expect((await admin.GET(new Request("https://x.test/api/admin"))).status).toBe(401);
    expect((await admin.GET(new Request("https://x.test/api/admin", { headers: { cookie: "wa_admin=123.abc" } }))).status).toBe(401);
  });

  it("logs in with the right credentials and returns counted visits", async () => {
    const res = await admin.POST(post({ action: "login", user: "test-owner", pass: "test-password-123" }));
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    const token = cookie.match(/wa_admin=([^;]+)/)![1];

    const hit = (e: string, p: string, v: string) =>
      track.POST(new Request("https://x.test/api/track", { method: "POST", body: JSON.stringify({ e, p, v }), headers: { "x-forwarded-for": "198.51.100.7" } }));
    await hit("pv", "/", "aaaaaaaaaaaaaaaa");
    await hit("pv", "/e/k2", "aaaaaaaaaaaaaaaa");
    await hit("pv", "/e/k2", "bbbbbbbbbbbbbbbb");
    await hit("share", "/e/k2", "bbbbbbbbbbbbbbbb");
    await hit("pv", "/<script>", "cccccccccccccccc"); // rejected

    const stats = await (await admin.GET(new Request("https://x.test/api/admin?range=24h", { headers: { cookie: `wa_admin=${token}` } }))).json();
    expect(stats.visitors).toBe(2);
    expect(stats.pageViews).toBe(3);
    expect(stats.path["/e/k2"]).toBe(2);
    expect(stats.ev.share).toBe(1);
    expect(stats.series).toHaveLength(24);
  });

  it("limits repeated failed logins from one address", async () => {
    let last = 0;
    for (let i = 0; i < 10; i++) last = (await admin.POST(post({ action: "login", user: "x", pass: "y" }, "192.0.2.50"))).status;
    expect(last).toBe(429);
  });

  it("rejects an expired or forged session", () => {
    const old = admin.makeToken(Date.now() - 8 * 86400_000);
    expect(admin.validToken(old)).toBe(false);
    const t = admin.makeToken();
    const forged = t.slice(0, -1) + (t.endsWith("0") ? "1" : "0");
    expect(admin.validToken(forged)).toBe(false);
    expect(admin.validToken(admin.makeToken())).toBe(true);
  });
});
