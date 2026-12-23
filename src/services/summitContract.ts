import type { AdSlotId } from "../core/ads";
import type { ConsentState } from "../core/consent";
import type { ParentalSettings } from "../core/parental";
import { isWithinQuietHours } from "../core/parental";
import type { PlatformId } from "../platforms/types";

/**
 * Open-core seam for NOIC Survival LLC + Summit.
 *
 * This public repo owns the TV client and native Sponsored slots.
 * Summit's private cloud owns bidding, profiling, fraud, and OEM APIs.
 * These four hooks are privacy-first: no names, emails, DUID, or raw
 * watch-history titles leave the device. Live JSON can drop in by matching
 * the `schema` field on each payload.
 */

export const SUMMIT_SCHEMAS = {
  placementRequest: "tvplaya.summit.placement.request.v1",
  placementResponse: "tvplaya.summit.placement.response.v1",
  consentFlags: "tvplaya.summit.consent.v1",
  event: "tvplaya.summit.event.v1",
  taste: "tvplaya.summit.taste.v1",
} as const;

export type HouseholdRef = string;

export interface NannySafetyFlags {
  kidsProfile: boolean;
  quietHoursActive: boolean;
  ratingCeiling: string;
  suppressSponsored: boolean;
}

export interface ConsentFlags {
  schema: typeof SUMMIT_SCHEMAS.consentFlags;
  personalizedAds: boolean;
  analytics: boolean;
  profiling: boolean;
  updatedAt: string;
}

export interface PlacementRequest {
  schema: typeof SUMMIT_SCHEMAS.placementRequest;
  requestId: string;
  slotId: AdSlotId;
  householdRef: HouseholdRef;
  deviceClass: PlatformId;
  consent: ConsentFlags;
  nanny: NannySafetyFlags;
  locale: string;
}

export interface SummitCreative {
  id: string;
  headline: string;
  body: string;
  cta: string;
  destinationUrl: string;
  advertiser: string;
  durationMs: number;
}

export interface PlacementResponse {
  schema: typeof SUMMIT_SCHEMAS.placementResponse;
  requestId: string;
  fill: "house" | "direct" | "network" | "empty";
  creative: SummitCreative | null;
}

export type SummitEventKind = "impression" | "click" | "dismiss" | "resume" | "hud_open" | "voice_preview";

export interface SignedEventTelemetry {
  schema: typeof SUMMIT_SCHEMAS.event;
  eventId: string;
  kind: SummitEventKind;
  slotId?: AdSlotId;
  occurredAt: string;
  /** Device-side placeholder; Summit's client signs before ingest. */
  signature: string;
}

export interface AggregatedTasteSummary {
  schema: typeof SUMMIT_SCHEMAS.taste;
  windowDays: number;
  householdRef: HouseholdRef;
  topGenres: { genre: string; weight: number }[];
}

export interface SummitHooks {
  requestPlacement(request: PlacementRequest): Promise<PlacementResponse>;
  reportEvent(event: SignedEventTelemetry): Promise<void>;
  submitTaste(summary: AggregatedTasteSummary): Promise<void>;
}

export function toConsentFlags(consent: ConsentState): ConsentFlags {
  return {
    schema: SUMMIT_SCHEMAS.consentFlags,
    personalizedAds: consent.personalizedAds,
    analytics: consent.analytics,
    profiling: consent.profiling,
    updatedAt: consent.updatedAt,
  };
}

export function toNannySafetyFlags(parental: ParentalSettings, now = new Date()): NannySafetyFlags {
  const quiet = isWithinQuietHours(parental.quietHours, now);
  return {
    kidsProfile: parental.ratingCeiling === "TV-Y" || parental.ratingCeiling === "TV-G",
    quietHoursActive: quiet,
    ratingCeiling: parental.ratingCeiling,
    suppressSponsored: quiet,
  };
}

export function buildPlacementRequest(input: {
  slotId: AdSlotId;
  householdRef: HouseholdRef;
  deviceClass: PlatformId;
  consent: ConsentState;
  parental: ParentalSettings;
  requestId?: string;
  now?: Date;
}): PlacementRequest {
  return {
    schema: SUMMIT_SCHEMAS.placementRequest,
    requestId: input.requestId ?? `plc-${input.slotId}-${input.now?.getTime() ?? Date.now()}`,
    slotId: input.slotId,
    householdRef: input.householdRef,
    deviceClass: input.deviceClass,
    consent: toConsentFlags(input.consent),
    nanny: toNannySafetyFlags(input.parental, input.now),
    locale: "en-US",
  };
}

export function buildSignedEvent(input: {
  kind: SummitEventKind;
  slotId?: AdSlotId;
  eventId?: string;
  occurredAt?: string;
}): SignedEventTelemetry {
  const occurredAt = input.occurredAt ?? new Date().toISOString();
  const eventId = input.eventId ?? `evt-${input.kind}-${occurredAt}`;
  return {
    schema: SUMMIT_SCHEMAS.event,
    eventId,
    kind: input.kind,
    slotId: input.slotId,
    occurredAt,
    signature: `pending:${eventId}`,
  };
}

export function buildTasteSummary(input: {
  householdRef: HouseholdRef;
  genreWeights: Record<string, number>;
  windowDays?: number;
}): AggregatedTasteSummary {
  const topGenres = Object.entries(input.genreWeights)
    .map(([genre, weight]) => ({ genre, weight }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);
  return {
    schema: SUMMIT_SCHEMAS.taste,
    windowDays: input.windowDays ?? 14,
    householdRef: input.householdRef,
    topGenres,
  };
}

/** Local stub: always house-fill so the public client works without Summit. */
export function createLocalSummitStub(): SummitHooks {
  return {
    async requestPlacement(request) {
      if (request.nanny.suppressSponsored) {
        return { schema: SUMMIT_SCHEMAS.placementResponse, requestId: request.requestId, fill: "empty", creative: null };
      }
      return { schema: SUMMIT_SCHEMAS.placementResponse, requestId: request.requestId, fill: "house", creative: null };
    },
    async reportEvent() {
      /* Summit ingest is private. */
    },
    async submitTaste() {
      /* Summit ingest is private. */
    },
  };
}

export const DEMO_HOUSEHOLD_REF = "hh_tvplaya_local";
