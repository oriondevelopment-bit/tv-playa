import { describe, expect, it } from "vitest";
import { DEFAULT_CONSENT } from "../core/consent";
import { DEFAULT_PARENTAL } from "../core/parental";
import {
  CLIENT_DISPLAY_EVENTS,
  DEMO_HOUSEHOLD_ID,
  SERVER_CONFIRMED_EVENTS,
  SUMMIT_ENDPOINTS,
  SUMMIT_HMAC_HEADERS,
  SUMMIT_PLACEMENT_TTL_SEC,
  assertClientEventAllowed,
  buildDisplayEvent,
  buildPlacementDecideRequest,
  buildTasteSummary,
  createTvPlayaBackendStub,
  familySafeRequired,
  toHouseholdConsent,
  toNannySafetyFlags,
} from "./summitContract";

describe("Summit open-core contract", () => {
  it("documents HMAC-only server-to-server endpoints with no client secrets", () => {
    expect(SUMMIT_HMAC_HEADERS).toEqual({ key: "X-Summit-Key", signature: "X-Summit-Signature" });
    expect(SUMMIT_ENDPOINTS.placementsDecide).toBe("POST /api/v1/tvplaya/placements/decide");
    expect(SUMMIT_ENDPOINTS.householdConsent).toContain("/api/v1/tvplaya/households/{household_id}/consent");
    expect(SUMMIT_ENDPOINTS.events).toBe("POST /api/v1/tvplaya/events");
    expect(SUMMIT_ENDPOINTS.tasteSummary).toContain("/taste-summary");
    expect(SUMMIT_PLACEMENT_TTL_SEC).toBe(600);
  });

  it("builds placement decide + consent payloads with nanny / COPPA family-safe flags", () => {
    const request = buildPlacementDecideRequest({
      slotId: "home-hero",
      deviceClass: "browser",
      consent: { ...DEFAULT_CONSENT, personalizedAds: true },
      parental: DEFAULT_PARENTAL,
      now: new Date("2026-12-23T15:00:00Z"),
    });
    expect(request.household_id).toBe(DEMO_HOUSEHOLD_ID);
    expect(request.personalized_ads_opt_in).toBe(true);
    const nanny = toNannySafetyFlags(DEFAULT_PARENTAL, new Date("2026-12-23T15:00:00Z"));
    expect(request.nanny_mode_active).toBe(nanny.nanny_mode_active);
    expect(familySafeRequired({ nanny_mode_active: true, kids_profile: false, coppa_restricted: false })).toBe(true);
    const consent = toHouseholdConsent(DEFAULT_CONSENT, DEFAULT_PARENTAL);
    expect(consent.consent_version).toBe(1);
    expect(consent.personalized_ads_opt_in).toBe(false);
  });

  it("allows client display events and rejects billable client emissions", () => {
    expect(CLIENT_DISPLAY_EVENTS).toContain("qr_displayed");
    expect(SERVER_CONFIRMED_EVENTS).toEqual(["qr_scan", "affiliate_click", "iap_convert"]);
    expect(() => assertClientEventAllowed("affiliate_click")).toThrow(/server-side/);
    const event = buildDisplayEvent({ kind: "impression", slotId: "home-hero", eventId: "evt-1" });
    expect(event.kind).toBe("impression");
  });

  it("taste summary is backend-to-backend with no PII fields", () => {
    const taste = buildTasteSummary({
      genreAffinities: { action: 3, family: 1 },
      optInDemographics: { region: "US-West" },
    });
    expect(taste.window_days).toBe(14);
    expect(JSON.stringify(taste)).not.toMatch(/email|duid|password|title/i);
  });

  it("TV Playa backend stub never requires Summit HMAC secrets", async () => {
    const stub = createTvPlayaBackendStub();
    const request = buildPlacementDecideRequest({
      slotId: "scan-card",
      deviceClass: "tizen",
      consent: DEFAULT_CONSENT,
      parental: DEFAULT_PARENTAL,
      now: new Date("2026-12-23T15:00:00Z"),
    });
    const decision = await stub.decidePlacement(request);
    expect(decision.ttl_sec).toBe(600);
    expect(decision.placement_token).toBeTruthy();
    expect(["house", "contextual"]).toContain(decision.fill);
    await expect(stub.reportDisplayEvent(buildDisplayEvent({ kind: "dismiss" }))).resolves.toBeUndefined();
    await expect(
      stub.reportDisplayEvent({ ...buildDisplayEvent({ kind: "impression" }), kind: "affiliate_click" as never }),
    ).rejects.toThrow(/server-side/);
  });
});
