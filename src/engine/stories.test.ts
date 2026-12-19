import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileStory } from "../../scripts/build-story";
import { validateEvent } from "./validate";

const dir = join(import.meta.dirname, "..", "..", "stories");
const slugs = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

describe("stories/", () => {
  it.each(slugs)("%s compiles to a valid event", (slug) => {
    const e = compileStory(slug);
    expect(validateEvent(e, slug)).toEqual([]);
    expect(new Set(e.messages.map((m) => m.id)).size).toBe(e.messages.length);
  });
});
