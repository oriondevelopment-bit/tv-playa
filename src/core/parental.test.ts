import { describe, expect, it } from "vitest";
import { titleById } from "./catalog";
import {
  DEFAULT_PARENTAL,
  DEMO_PIN,
  evaluateTitle,
  isWithinQuietHours,
  pinMatches,
} from "./parental";

describe("parental policy", () => {
  it("documents the demo PIN as 0000", () => {
    expect(DEMO_PIN).toBe("0000");
    expect(pinMatches(DEFAULT_PARENTAL, "0000")).toBe(true);
    expect(pinMatches(DEFAULT_PARENTAL, "1234")).toBe(false);
  });

  it("blocks titles above the rating ceiling", () => {
    const reacher = titleById("reacher");
    if (!reacher) throw new Error("missing fixture");
    const decision = evaluateTitle(reacher, { ...DEFAULT_PARENTAL, ratingCeiling: "TV-PG" }, new Date("2026-12-23T15:00:00"));
    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("rating");
  });

  it("treats quiet hours that wrap midnight", () => {
    const hours = { start: "21:00", end: "07:00", enabled: true };
    expect(isWithinQuietHours(hours, new Date("2026-12-23T22:15:00"))).toBe(true);
    expect(isWithinQuietHours(hours, new Date("2026-12-23T02:00:00"))).toBe(true);
    expect(isWithinQuietHours(hours, new Date("2026-12-23T18:00:00"))).toBe(false);
  });
});
