import { describe, expect, it } from "vitest";
import { FORBIDDEN_BRAND_COPY, NOIC_PUBLIC_URL } from "./brand";
import { HOUSE_ADS, fillNativeSlot, resolveSlot, sponsoredLabel } from "./ads";
import { FREE_ENTITLEMENT, activateDemoPlan } from "./entitlement";
import { SUMMIT_PLACEMENT_TTL_SEC, type PlacementDecision } from "../services/summitContract";

describe("native ad engine", () => {
  it("labels every fill as Sponsored with brand-safe house copy", () => {
    expect(sponsoredLabel()).toBe("Sponsored");
    const resolved = resolveSlot("home-hero", FREE_ENTITLEMENT);
    expect(resolved?.label).toBe("Sponsored");
    expect(resolved?.creative.title).toBe("No One Is Coming — Book + Off-Grid App");
    expect(resolved?.link.url).toContain(NOIC_PUBLIC_URL.replace("https://", ""));
    expect(resolved?.link.url).toContain("utm_source=tvplaya");
    const blob = HOUSE_ADS.map((ad) => `${ad.title} ${ad.body} ${ad.cta}`).join("\n");
    for (const pattern of FORBIDDEN_BRAND_COPY) {
      expect(blob).not.toMatch(pattern);
    }
  });

  it("hides every slot when Pro / Family Pass is active", () => {
    const pro = activateDemoPlan("family");
    expect(resolveSlot("home-hero", pro)).toBeNull();
    expect(resolveSlot("ambient-idle", pro)).toBeNull();
    expect(resolveSlot("scan-card", pro)).toBeNull();
  });

  it("preloads the three locked NOIC house cards", () => {
    const slots = HOUSE_ADS.map((ad) => ad.slot).sort();
    expect(slots).toEqual(["ambient-idle", "home-hero", "scan-card"]);
    expect(HOUSE_ADS.find((ad) => ad.slot === "scan-card")?.title).toMatch(/When the Grid Goes Down/);
    expect(HOUSE_ADS.find((ad) => ad.slot === "ambient-idle")?.title).toMatch(/Stay Ready/);
  });

  it("fills native slots from a PlacementDecision and still hides them for Pro", () => {
    const house: PlacementDecision = {
      decision_id: "d1",
      placement_token: "tok",
      ttl_sec: SUMMIT_PLACEMENT_TTL_SEC,
      fill: "house",
      family_safe_mode: false,
      creative: null,
    };
    expect(fillNativeSlot("home-hero", FREE_ENTITLEMENT, house)?.creative.id).toBe("house-hud-banner");

    const empty: PlacementDecision = { ...house, fill: "empty" };
    expect(fillNativeSlot("home-hero", FREE_ENTITLEMENT, empty)).toBeNull();

    const direct: PlacementDecision = {
      decision_id: "d2",
      placement_token: "tok-2",
      ttl_sec: 600,
      fill: "direct",
      family_safe_mode: false,
      creative: {
        id: "summit-1",
        headline: "Summit fill",
        body: "Privacy-first placement",
        cta: "Learn more",
        destination_url: "https://example.com/summit",
        advertiser: "Summit",
        disclosure_label: "Sponsored",
        tracking_url: "https://example.com/t",
        viewability_rule: "iab_viewable_2sec_50pct",
        duration_ms: 8000,
      },
    };
    const filled = fillNativeSlot("home-hero", FREE_ENTITLEMENT, direct);
    expect(filled?.creative.title).toBe("Summit fill");
    expect(filled?.link.url).toBe("https://example.com/summit");
    expect(fillNativeSlot("home-hero", activateDemoPlan("pro"), direct)).toBeNull();
    expect(fillNativeSlot("home-hero", FREE_ENTITLEMENT, { ...direct, family_safe_mode: true })?.creative.id).toBe(
      "house-hud-banner",
    );
  });
});
