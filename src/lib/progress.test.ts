import { describe, expect, it } from "vitest";
import { unreadOf } from "./progress";

describe("unreadOf", () => {
  it("counts every message as unread for a chat never opened", () => {
    expect(unreadOf("a", 130, {})).toBe(130);
  });
  it("drops as messages are read", () => {
    expect(unreadOf("a", 130, { a: { lastId: "x", read: 21, finished: false } })).toBe(109);
  });
  it("is zero once the chat is finished, even in Highlights", () => {
    expect(unreadOf("a", 130, { a: { lastId: "x", read: 90, finished: true } })).toBe(0);
  });
  it("never goes below zero if an event got shorter", () => {
    expect(unreadOf("a", 50, { a: { lastId: "x", read: 80, finished: false } })).toBe(0);
  });
});
