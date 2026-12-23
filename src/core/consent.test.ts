import { describe, expect, it } from "vitest";
import { DEFAULT_CONSENT, loadConsent, saveConsent, toggleConsent } from "./consent";
import { MemoryStore } from "./storage";

describe("privacy consent", () => {
  it("defaults to opted-out and persists toggles", () => {
    const store = new MemoryStore();
    expect(loadConsent(store)).toMatchObject({
      personalizedAds: false,
      analytics: false,
      profiling: false,
    });
    const next = toggleConsent(DEFAULT_CONSENT, "analytics", "2026-12-23T00:00:00.000Z");
    expect(next.analytics).toBe(true);
    saveConsent(store, next);
    expect(loadConsent(store).analytics).toBe(true);
  });
});
