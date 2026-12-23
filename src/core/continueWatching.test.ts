import { describe, expect, it } from "vitest";
import { DEFAULT_CONTINUE, hydrateContinue, lastWatchedTitle, markProgress } from "./continueWatching";

describe("continue watching", () => {
  it("hydrates catalog titles and prefers the most recent", () => {
    const items = hydrateContinue(DEFAULT_CONTINUE);
    expect(items[0]?.title.name).toBe("The Chosen");
    expect(lastWatchedTitle(DEFAULT_CONTINUE)?.id).toBe("the-chosen");
  });

  it("moves a resumed title to the front", () => {
    const next = markProgress(DEFAULT_CONTINUE, "stranger-things", 0.9, "2026-12-23T12:00:00.000Z");
    expect(next[0]?.titleId).toBe("stranger-things");
    expect(next[0]?.progress).toBe(0.9);
  });
});
