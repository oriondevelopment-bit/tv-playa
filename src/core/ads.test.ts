import { describe, expect, it } from "vitest";
import { HOUSE_ADS, resolveSlot, sponsoredLabel } from "./ads";
import { FREE_ENTITLEMENT, activateDemoPlan } from "./entitlement";

describe("native ad engine", () => {
  it("labels every fill as Sponsored", () => {
    expect(sponsoredLabel()).toBe("Sponsored");
    const resolved = resolveSlot("home-hero", FREE_ENTITLEMENT);
    expect(resolved?.label).toBe("Sponsored");
    expect(resolved?.creative.title).toMatch(/No One Is Coming/);
    expect(resolved?.link.url).toContain("utm_source=tvplaya");
  });

  it("hides every slot when Pro / Family Pass is active", () => {
    const pro = activateDemoPlan("family");
    expect(resolveSlot("home-hero", pro)).toBeNull();
    expect(resolveSlot("ambient-idle", pro)).toBeNull();
    expect(resolveSlot("scan-card", pro)).toBeNull();
  });

  it("preloads house ads into all three locked slots", () => {
    const slots = HOUSE_ADS.map((ad) => ad.slot).sort();
    expect(slots).toEqual(["ambient-idle", "home-hero", "scan-card"]);
  });
});
