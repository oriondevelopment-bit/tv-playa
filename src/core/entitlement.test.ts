import { describe, expect, it } from "vitest";
import { MemoryStore } from "./storage";
import { FREE_ENTITLEMENT, activateDemoPlan, isPro, loadEntitlement, saveEntitlement } from "./entitlement";

describe("entitlement", () => {
  it("defaults to free and treats family as Pro", () => {
    expect(isPro(FREE_ENTITLEMENT)).toBe(false);
    expect(isPro(activateDemoPlan("family"))).toBe(true);
  });

  it("round-trips through storage", () => {
    const store = new MemoryStore();
    const demo = activateDemoPlan("pro", "2026-12-23T00:00:00.000Z");
    saveEntitlement(store, demo);
    expect(loadEntitlement(store)).toEqual(demo);
  });
});
