import type { AdSlotId } from "../core/ads";
import type { ConsentState } from "../core/consent";
import type { ParentalSettings } from "../core/parental";
import { isWithinQuietHours } from "../core/parental";
import type { PlatformId } from "../platforms/types";

/**
 * Exact Summit JSON contract (open-core).
 *
 * Architecture rule: the public TV client NEVER calls Summit.
 * Only TV Playa's closed-source backend calls Summit server-to-server
 * with HMAC headers `X-Summit-Key` + `X-Summit-Signature`.
 * Zero Summit secrets belong in this repository.
 */

export const SUMMIT_HMAC_HEADERS = {
  key: "X-Summit-Key",
  signature: "X-Summit-Signature",
} as const;

export const SUMMIT_PLACEMENT_TTL_SEC = 600;

export const SUMMIT_ENDPOINTS = {
  placementsDecide: "POST /api/v1/tvplaya/placements/decide",
  householdConsent: "PUT /api/v1/tvplaya/households/{household_id}/consent",
  events: "POST /api/v1/tvplaya/events",
  tasteSummary: "POST /api/v1/tvplaya/households/{household_id}/taste-summary",
} as const;

export const DEMO_HOUSEHOLD_ID = "hh_tvplaya_local";
/** @deprecated Use DEMO_HOUSEHOLD_ID. */
export const DEMO_HOUSEHOLD_REF = DEMO_HOUSEHOLD_ID;

export type HouseholdId = string;

export interface NannySafetyFlags {
  nanny_mode_active: boolean;
  kids_profile: boolean;
  coppa_restricted: boolean;
  quiet_hours_active: boolean;
  rating_ceiling: string;
}

export function familySafeRequired(flags: Pick<NannySafetyFlags, "nanny_mode_active" | "kids_profile" | "coppa_restricted">): boolean {
  return flags.nanny_mode_active || flags.kids_profile || flags.coppa_restricted;
}

export interface PlacementDecideRequest {
  household_id: HouseholdId;
  slot_id: AdSlotId;
  device_class: PlatformId;
  locale: string;
  nanny_mode_active: boolean;
  kids_profile: boolean;
  coppa_restricted: boolean;
  personalized_ads_opt_in: boolean;
}

export interface SummitCreative {
  id: string;
  headline: string;
  body: string;
  cta: string;
  destination_url: string;
  advertiser: string;
  disclosure_label: "Sponsored";
  tracking_url: string;
  viewability_rule: string;
  duration_ms: number;
}

export type PlacementFill = "house" | "direct" | "network" | "contextual" | "empty";

export interface PlacementDecision {
  decision_id: string;
  placement_token: string;
  ttl_sec: typeof SUMMIT_PLACEMENT_TTL_SEC;
  fill: PlacementFill;
  family_safe_mode: boolean;
  creative: SummitCreative | null;
}

/** @deprecated Use PlacementDecision — kept as a name alias for older call sites. */
export type PlacementResponse = PlacementDecision;

export interface HouseholdConsentPayload {
  consent_version: number;
  personalized_ads_opt_in: boolean;
  taste_profiling_opt_in: boolean;
  demographics_opt_in: boolean;
  coarse_location_opt_in: boolean;
  nanny_mode_active: boolean;
  kids_profile: boolean;
  coppa_restricted: boolean;
  updated_at: string;
}

export type ClientDisplayEventKind =
  | "impression"
  | "viewable_impression"
  | "dismiss"
  | "voice_engagement"
  | "qr_displayed"
  | "companion_handoff";

export type ServerConfirmedEventKind = "qr_scan" | "affiliate_click" | "iap_convert";

export const CLIENT_DISPLAY_EVENTS: ClientDisplayEventKind[] = [
  "impression",
  "viewable_impression",
  "dismiss",
  "voice_engagement",
  "qr_displayed",
  "companion_handoff",
];

export const SERVER_CONFIRMED_EVENTS: ServerConfirmedEventKind[] = ["qr_scan", "affiliate_click", "iap_convert"];

export interface ClientDisplayEvent {
  event_id: string;
  kind: ClientDisplayEventKind;
  household_id: HouseholdId;
  slot_id?: AdSlotId;
  decision_id?: string;
  occurred_at: string;
}

export interface TasteSummaryPayload {
  household_id: HouseholdId;
  window_days: number;
  genre_affinities: Record<string, number>;
  daypart_weights: Record<string, number>;
  active_platforms: PlatformId[];
  opt_in_demographics?: { age_bracket?: string; region?: string };
}

/**
 * Client-facing TV Playa backend. This is NOT a Summit SDK.
 * The closed-source backend translates these into HMAC-signed Summit calls.
 */
export interface TvPlayaBackend {
  decidePlacement(request: PlacementDecideRequest): Promise<PlacementDecision>;
  putConsent(householdId: HouseholdId, consent: HouseholdConsentPayload): Promise<void>;
  reportDisplayEvent(event: ClientDisplayEvent): Promise<void>;
}

export function isClientDisplayEvent(kind: string): kind is ClientDisplayEventKind {
  return (CLIENT_DISPLAY_EVENTS as string[]).includes(kind);
}

export function isServerConfirmedEvent(kind: string): kind is ServerConfirmedEventKind {
  return (SERVER_CONFIRMED_EVENTS as string[]).includes(kind);
}

export function assertClientEventAllowed(kind: string): asserts kind is ClientDisplayEventKind {
  if (isServerConfirmedEvent(kind)) {
    throw new Error(`${kind} is billable and must be confirmed server-side — the TV client must not emit it`);
  }
  if (!isClientDisplayEvent(kind)) {
    throw new Error(`Unknown display event: ${kind}`);
  }
}

export function toNannySafetyFlags(parental: ParentalSettings, now = new Date()): NannySafetyFlags {
  const quiet = isWithinQuietHours(parental.quietHours, now);
  const kids = parental.ratingCeiling === "TV-Y" || parental.ratingCeiling === "TV-G";
  return {
    nanny_mode_active: quiet || kids,
    kids_profile: kids,
    coppa_restricted: kids,
    quiet_hours_active: quiet,
    rating_ceiling: parental.ratingCeiling,
  };
}

export function toHouseholdConsent(
  consent: ConsentState,
  parental: ParentalSettings,
  now = new Date(),
): HouseholdConsentPayload {
  const nanny = toNannySafetyFlags(parental, now);
  return {
    consent_version: consent.version,
    personalized_ads_opt_in: consent.personalizedAds,
    taste_profiling_opt_in: consent.tasteProfiling,
    demographics_opt_in: consent.demographics,
    coarse_location_opt_in: consent.coarseLocation,
    nanny_mode_active: nanny.nanny_mode_active,
    kids_profile: nanny.kids_profile,
    coppa_restricted: nanny.coppa_restricted,
    updated_at: consent.updatedAt,
  };
}

export function buildPlacementDecideRequest(input: {
  slotId: AdSlotId;
  householdId?: HouseholdId;
  deviceClass: PlatformId;
  consent: ConsentState;
  parental: ParentalSettings;
  now?: Date;
}): PlacementDecideRequest {
  const nanny = toNannySafetyFlags(input.parental, input.now);
  return {
    household_id: input.householdId ?? DEMO_HOUSEHOLD_ID,
    slot_id: input.slotId,
    device_class: input.deviceClass,
    locale: "en-US",
    nanny_mode_active: nanny.nanny_mode_active,
    kids_profile: nanny.kids_profile,
    coppa_restricted: nanny.coppa_restricted,
    personalized_ads_opt_in: input.consent.personalizedAds,
  };
}

export function buildDisplayEvent(input: {
  kind: ClientDisplayEventKind;
  householdId?: HouseholdId;
  slotId?: AdSlotId;
  decisionId?: string;
  eventId?: string;
  occurredAt?: string;
}): ClientDisplayEvent {
  assertClientEventAllowed(input.kind);
  const occurred_at = input.occurredAt ?? new Date().toISOString();
  return {
    event_id: input.eventId ?? `evt-${input.kind}-${occurred_at}`,
    kind: input.kind,
    household_id: input.householdId ?? DEMO_HOUSEHOLD_ID,
    slot_id: input.slotId,
    decision_id: input.decisionId,
    occurred_at,
  };
}

export function buildTasteSummary(input: {
  householdId?: HouseholdId;
  genreAffinities: Record<string, number>;
  daypartWeights?: Record<string, number>;
  activePlatforms?: PlatformId[];
  windowDays?: number;
  optInDemographics?: TasteSummaryPayload["opt_in_demographics"];
}): TasteSummaryPayload {
  return {
    household_id: input.householdId ?? DEMO_HOUSEHOLD_ID,
    window_days: input.windowDays ?? 14,
    genre_affinities: input.genreAffinities,
    daypart_weights: input.daypartWeights ?? { daytime: 0.4, primetime: 0.6 },
    active_platforms: input.activePlatforms ?? ["tizen"],
    opt_in_demographics: input.optInDemographics,
  };
}

/** Local TV Playa backend stub. Does not contact Summit and holds no HMAC secrets. */
export function createTvPlayaBackendStub(): TvPlayaBackend {
  return {
    async decidePlacement(request) {
      const family = familySafeRequired(request);
      return {
        decision_id: `dec-${request.slot_id}-${request.household_id}`,
        placement_token: `tok-${request.slot_id}`,
        ttl_sec: SUMMIT_PLACEMENT_TTL_SEC,
        fill: family ? "contextual" : "house",
        family_safe_mode: family,
        creative: null,
      };
    },
    async putConsent() {
      /* Closed-source backend forwards HMAC-signed PUT to Summit. */
    },
    async reportDisplayEvent(event) {
      assertClientEventAllowed(event.kind);
    },
  };
}

/** @deprecated Use createTvPlayaBackendStub. */
export const createLocalSummitStub = createTvPlayaBackendStub;
