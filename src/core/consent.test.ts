import { describe, expect, it } from "vitest";
import { DEFAULT_CONSENT, loadConsent, saveConsent, toggleConsent } from "./consent";
import { MemoryStore } from "./storage";

describe("privacy consent", () => {
  it("defaults to opted-out and persists toggles", () => {
    const store = new MemoryStore();
    expect(loadConsent(store)).toMatchObject({
      version: 1,
      personalizedAds: false,
      tasteProfiling: false,
      demographics: false,
      coarseLocation: false,
    });
    const next = toggleConsent(DEFAULT_CONSENT, "tasteProfiling", "2026-12-23T00:00:00.000Z");
    expect(next.tasteProfiling).toBe(true);
    saveConsent(store, next);
    expect(loadConsent(store).tasteProfiling).toBe(true);
  });
});
