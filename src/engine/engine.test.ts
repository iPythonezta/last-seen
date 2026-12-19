import { describe, expect, it } from "vitest";
import { buildSchedule, highlightIndices, readMs, MIN_READ_MS, MAX_READ_MS, CATCHUP_MAX_GAP_MS } from "./timeline";
import { isFaithful, validateEvent } from "./validate";
import type { HistoryEvent, Message } from "./types";

const src = { title: "Log", ref: "p. 1", url: "https://example.org" };
const msg = (id: string, t: string, extra: Partial<Message> = {}): Message => ({
  id, t, approx: false, from: "a", type: "text", text: "Short line.", source: src, ...extra,
});

describe("readMs", () => {
  const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");
  const media = { src: "x.jpg", alt: "x", credit: "c", license: "PD", sourceUrl: "https://example.org" };

  it("gives a photo with a long narrator text time to read it, caption included", () => {
    const bare = readMs(msg("p", "1947-08-14T00:00:00", { from: "narrator", type: "image", text: "", media }));
    const long = readMs(msg("p", "1947-08-14T00:00:00", { from: "narrator", type: "image", text: words(40), media: { ...media, caption: words(20) } }));
    expect(long).toBeGreaterThan(bare + 60 * 200); // every one of the 60 words counts
  });

  it("does not cut long context lines short", () => {
    expect(readMs(msg("n", "1947-08-14T00:00:00", { from: "narrator", text: words(55) }))).toBeGreaterThan(14_000);
    expect(readMs(msg("n", "1947-08-14T00:00:00", { text: words(500) }))).toBe(MAX_READ_MS);
  });
});

describe("buildSchedule", () => {
  const msgs = [
    msg("1", "1970-04-13T21:00:00"),
    msg("2", "1970-04-13T21:00:00"),
    msg("3", "1970-04-13T21:05:00"),
    msg("4", "1970-04-13T23:10:00", { highlight: true }),
  ];

  it("live mode keeps the original gaps", () => {
    const s = buildSchedule(msgs, "live");
    expect(s[1].waitMs).toBe(MIN_READ_MS); // same timestamp: reading floor only
    // pinned to real time: message 3 lands 5 min after message 1
    expect(s[1].waitMs + s[2].waitMs).toBe(5 * 60_000);
  });

  it("catch up compresses 1 hour to 1 minute and clamps long gaps", () => {
    const s = buildSchedule(msgs, "catchup");
    expect(s[2].waitMs).toBe(5000); // 5 min of history = 5 s
    expect(s[3].waitMs).toBe(CATCHUP_MAX_GAP_MS);
  });

  it("highlights keeps highlights and the narrator line before each", () => {
    const m = [msg("1", "1970-01-01T00:00:00"), msg("n", "1970-01-01T00:01:00", { from: "narrator", source: undefined }), msg("h", "1970-01-01T00:02:00", { highlight: true })];
    expect(highlightIndices(m)).toEqual([1, 2]);
    expect(buildSchedule(m, "highlights").map((x) => x.msg.id)).toEqual(["n", "h"]);
  });

  it("highlights keeps up to two narrator lines before a highlight and one after", () => {
    const n = (id: string) => msg(id, "1970-01-01T00:00:00", { from: "narrator", source: undefined });
    const m = [msg("x0", "1970-01-01T00:00:00"), n("n0"), n("n1"), n("n2"), msg("h", "1970-01-01T00:01:00", { highlight: true }), n("n3"), n("n4"), msg("x", "1970-01-01T00:02:00")];
    expect(highlightIndices(m)).toEqual([2, 3, 4, 5]);
  });

  it("highlights keeps the story's opening narrator lines", () => {
    const n = (id: string) => msg(id, "1970-01-01T00:00:00", { from: "narrator", source: undefined });
    const m = [n("a"), n("b"), n("c"), n("d"), msg("x", "1970-01-01T00:01:00"), msg("h", "1970-01-01T00:02:00", { highlight: true })];
    expect(highlightIndices(m)).toEqual([0, 1, 2, 5]);
  });

  it("narrator lines get no typing dots", () => {
    const m = [msg("1", "1970-01-01T00:00:00"), msg("n", "1970-01-01T00:01:00", { from: "narrator" })];
    expect(buildSchedule(m, "catchup")[1].typingMs).toBe(0);
  });
});

describe("isFaithful", () => {
  it("applies fixes that join OCR-split words", () => {
    expect(isFaithful("the 13th to Karachi", "the 13 th to Karachi", [["13 th", "13th"]])).toBe(true);
    expect(isFaithful("the 13th to Karachi", "the 13 th to Karachi")).toBe(false);
  });
  it("allows cuts, case and punctuation changes", () => {
    expect(isFaithful("Houston, we've had a problem…", "HOUSTON, WE'VE HAD A PROBLEM. We've had a MAIN B BUS UNDERVOLT.")).toBe(true);
  });
  it("rejects added or reordered words", () => {
    expect(isFaithful("Houston, we have a big problem", "Houston, we've had a problem.")).toBe(false);
    expect(isFaithful("problem Houston", "Houston, we've had a problem.")).toBe(false);
  });
  it("allows listed OCR fixes", () => {
    expect(isFaithful("We're trying", "We're tryinp", [["tryinp", "trying"]])).toBe(true);
    expect(isFaithful("We're trying", "We're tryinp")).toBe(false);
  });
});

describe("validateEvent", () => {
  const base: HistoryEvent = {
    slug: "x", title: "X", subtitle: "s", dateLabel: "d", tone: "tense", whatHappenedNext: "w",
    clocks: [{ id: "c", label: "C" }], members: [{ id: "a", name: "A" }], sources: [src],
    messages: [msg("1", "1970-01-01T00:00:00")],
  };
  it("passes a good event", () => expect(validateEvent(base)).toEqual([]));
  it("fails a person message with no source", () => {
    const e = { ...base, messages: [msg("1", "1970-01-01T00:00:00", { source: undefined })] };
    expect(validateEvent(e).join()).toMatch(/source/);
  });
  it("fails invented words", () => {
    const e = { ...base, messages: [msg("1", "1970-01-01T00:00:00", { text: "We are doomed", original: "We are fine" })] };
    expect(validateEvent(e).join()).toMatch(/not in the original/);
  });
  it("fails reactions and emojis in a tragic event", () => {
    const e = { ...base, tone: "tragic" as const, messages: [msg("1", "1970-01-01T00:00:00", { reactions: ["😢"], text: "Sinking 😢" })] };
    const errs = validateEvent(e).join();
    expect(errs).toMatch(/reactions/);
    expect(errs).toMatch(/emojis/);
  });
  it("checks quietFrom is a real time", () => {
    expect(validateEvent({ ...base, quietFrom: "1970-01-01T00:00" })).toEqual([]);
    expect(validateEvent({ ...base, quietFrom: "after the riots" }).join()).toMatch(/quietFrom/);
  });
});

describe("dates BC", () => {
  it("formats and groups expanded ISO years", async () => {
    const { formatDate, dayKey } = await import("./clocks");
    expect(formatDate("-000325-05-01T12:00:00", { id: "x", label: "x" })).toBe("1 May 326 BC");
    expect(dayKey("-000325-05-01T12:00:00")).not.toBe(dayKey("-000325-05-02T12:00:00"));
  });
});

describe("date-only clocks", () => {
  it("shows dates instead of times", async () => {
    const { formatOnClock } = await import("./clocks");
    const { toMs } = await import("./timeline");
    const c = { id: "x", label: "x", dateOnly: true };
    expect(formatOnClock(toMs("-000325-05-10T15:00:00"), c)).toBe("10 May");
    expect(formatOnClock(toMs("-000325-05-10T15:00:00"), c, true)).toBe("10 May 326 BC");
  });
});
