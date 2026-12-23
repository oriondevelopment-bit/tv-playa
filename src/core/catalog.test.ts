import { describe, expect, it } from "vitest";
import { TITLES, recommendFor } from "./catalog";

describe("recommendations", () => {
  it("prefers genres the household already watches", () => {
    const picks = recommendFor(["the-bear", "slow-horses", "shogun"], 6);
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.some((title) => title.genre === "drama")).toBe(true);
    expect(picks.every((title) => !["the-bear", "slow-horses", "shogun"].includes(title.id))).toBe(true);
  });

  it("covers the major streamers in the catalog", () => {
    const apps = new Set(TITLES.map((title) => title.app));
    for (const app of ["prime", "netflix", "hulu", "appletv", "angel"]) {
      expect(apps.has(app as never)).toBe(true);
    }
  });
});
