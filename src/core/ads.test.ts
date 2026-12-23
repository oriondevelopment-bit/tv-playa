import { describe, expect, it } from "vitest";
import { HOUSE_ADS, fillNativeSlot, resolveSlot, sponsoredLabel } from "./ads";
import { FREE_ENTITLEMENT, activateDemoPlan } from "./entitlement";
import { SUMMIT_SCHEMAS, type PlacementResponse } from "../services/summitContract";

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

  it("fills native slots from Summit JSON and still hides them for Pro", () => {
    const house: PlacementResponse = {
      schema: SUMMIT_SCHEMAS.placementResponse,
      requestId: "r1",
      fill: "house",
      creative: null,
    };
    expect(fillNativeSlot("home-hero", FREE_ENTITLEMENT, house)?.creative.id).toBe("house-book-vol1");

    const empty: PlacementResponse = { ...house, fill: "empty" };
    expect(fillNativeSlot("home-hero", FREE_ENTITLEMENT, empty)).toBeNull();

    const direct: PlacementResponse = {
      schema: SUMMIT_SCHEMAS.placementResponse,
      requestId: "r2",
      fill: "direct",
      creative: {
        id: "summit-1",
        headline: "Summit fill",
        body: "Privacy-first placement",
        cta: "Learn more",
        destinationUrl: "https://example.com/summit",
        advertiser: "Summit",
        durationMs: 8000,
      },
    };
    const filled = fillNativeSlot("home-hero", FREE_ENTITLEMENT, direct);
    expect(filled?.creative.title).toBe("Summit fill");
    expect(filled?.link.url).toBe("https://example.com/summit");
    expect(fillNativeSlot("home-hero", activateDemoPlan("pro"), direct)).toBeNull();
  });
});
