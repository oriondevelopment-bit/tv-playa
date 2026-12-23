import { describe, expect, it } from "vitest";
import { DEFAULT_CONSENT } from "../core/consent";
import { DEFAULT_PARENTAL } from "../core/parental";
import {
  DEMO_HOUSEHOLD_REF,
  SUMMIT_SCHEMAS,
  buildPlacementRequest,
  buildSignedEvent,
  buildTasteSummary,
  createLocalSummitStub,
  toConsentFlags,
  toNannySafetyFlags,
} from "./summitContract";

describe("Summit open-core hooks", () => {
  it("builds a placement request with consent and nanny safety flags", () => {
    const request = buildPlacementRequest({
      slotId: "home-hero",
      householdRef: DEMO_HOUSEHOLD_REF,
      deviceClass: "browser",
      consent: { ...DEFAULT_CONSENT, personalizedAds: true },
      parental: DEFAULT_PARENTAL,
      requestId: "plc-test",
      now: new Date("2026-12-23T15:00:00Z"),
    });
    expect(request.schema).toBe(SUMMIT_SCHEMAS.placementRequest);
    expect(request.consent).toEqual(toConsentFlags({ ...DEFAULT_CONSENT, personalizedAds: true }));
    expect(request.nanny).toEqual(toNannySafetyFlags(DEFAULT_PARENTAL, new Date("2026-12-23T15:00:00Z")));
    expect(request.nanny.ratingCeiling).toBe("TV-14");
  });

  it("signs event telemetry and aggregates taste without raw titles", () => {
    const event = buildSignedEvent({
      kind: "impression",
      slotId: "home-hero",
      eventId: "evt-1",
      occurredAt: "2026-12-23T15:00:00.000Z",
    });
    expect(event.schema).toBe(SUMMIT_SCHEMAS.event);
    expect(event.signature).toBe("pending:evt-1");
    const taste = buildTasteSummary({
      householdRef: DEMO_HOUSEHOLD_REF,
      genreWeights: { action: 3, family: 1, documentary: 2 },
    });
    expect(taste.schema).toBe(SUMMIT_SCHEMAS.taste);
    expect(taste.topGenres[0]).toEqual({ genre: "action", weight: 3 });
  });

  it("local stub house-fills so the public client works without Summit", async () => {
    const stub = createLocalSummitStub();
    const request = buildPlacementRequest({
      slotId: "scan-card",
      householdRef: DEMO_HOUSEHOLD_REF,
      deviceClass: "tizen",
      consent: DEFAULT_CONSENT,
      parental: DEFAULT_PARENTAL,
      requestId: "plc-house",
      now: new Date("2026-12-23T15:00:00Z"),
    });
    const response = await stub.requestPlacement(request);
    expect(response.fill).toBe("house");
    expect(response.creative).toBeNull();
    await expect(stub.reportEvent(buildSignedEvent({ kind: "click" }))).resolves.toBeUndefined();
    await expect(
      stub.submitTaste(buildTasteSummary({ householdRef: DEMO_HOUSEHOLD_REF, genreWeights: { drama: 1 } })),
    ).resolves.toBeUndefined();
  });
});
