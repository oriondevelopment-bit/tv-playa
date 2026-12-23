import type { PlacementResponse } from "../services/summitContract";
import { routeAffiliate, type AffiliateDestination, type RoutedLink } from "./affiliate";
import { isPro, type EntitlementState } from "./entitlement";

/**
 * Native in-app slots only. Never overlay third-party streaming apps
 * or linear / broadcast TV advertisements.
 */
export type AdSlotId = "home-hero" | "ambient-idle" | "scan-card";

export interface AdCreative {
  id: string;
  slot: AdSlotId;
  kicker: string;
  title: string;
  body: string;
  cta: string;
  destination: AffiliateDestination;
  campaign: string;
  accent: string;
}

export interface AdSlotConfig {
  id: AdSlotId;
  placement: string;
  rotation: "daily" | "session";
}

export const AD_SLOTS: AdSlotConfig[] = [
  { id: "home-hero", placement: "home.hero", rotation: "daily" },
  { id: "ambient-idle", placement: "ambient.idle", rotation: "session" },
  { id: "scan-card", placement: "health.scan", rotation: "session" },
];

export const HOUSE_ADS: AdCreative[] = [
  {
    id: "house-book-vol1",
    slot: "home-hero",
    kicker: "House · NOIC Survival LLC",
    title: "No One Is Coming · Vol. 1 Bug-In",
    body: "Stay put when help isn’t coming. 474 pages on water, food, heat, power, and medicine — written to be used by headlamp.",
    cta: "Open the book page",
    destination: "noic-book-vol1",
    campaign: "house-book-vol1",
    accent: "#c9a227",
  },
  {
    id: "house-app-radar",
    slot: "ambient-idle",
    kicker: "House · Android is live",
    title: "The whole book on your phone",
    body: "No One Is Coming works with no signal: SOS, First Aid, Fast Cards, and Radar — answers from the book, by voice or keyboard.",
    cta: "See the app",
    destination: "noic-app",
    campaign: "house-app",
    accent: "#d97706",
  },
  {
    id: "house-book-vol2",
    slot: "scan-card",
    kicker: "House · when you have to leave",
    title: "Vol. 2 Bug-Out is the other half",
    body: "Leaving, moving, and getting there. Pair it with a TV that is actually healthy — then pack the go-bag from the checklist.",
    cta: "Open Vol. 2",
    destination: "noic-book-vol2",
    campaign: "house-book-vol2",
    accent: "#7a4e1d",
  },
];

export interface ResolvedAd {
  creative: AdCreative;
  link: RoutedLink;
  label: "Sponsored";
}

export interface AdEngineConfig {
  slots: AdSlotConfig[];
  creatives: AdCreative[];
}

export const DEFAULT_AD_CONFIG: AdEngineConfig = {
  slots: AD_SLOTS,
  creatives: HOUSE_ADS,
};

export function resolveSlot(
  slotId: AdSlotId,
  entitlement: EntitlementState,
  config: AdEngineConfig = DEFAULT_AD_CONFIG,
): ResolvedAd | null {
  if (isPro(entitlement)) return null;
  const slot = config.slots.find((item) => item.id === slotId);
  if (!slot) return null;
  const creative = config.creatives.find((item) => item.slot === slotId);
  if (!creative) return null;
  return {
    creative,
    label: "Sponsored",
    link: routeAffiliate({
      destination: creative.destination,
      slot: slot.placement,
      campaign: creative.campaign,
    }),
  };
}

/**
 * Native Sponsored fill with the Summit placement hook.
 * Live JSON from Summit can swap house creatives without changing the slot UI.
 */
export function fillNativeSlot(
  slotId: AdSlotId,
  entitlement: EntitlementState,
  placement: PlacementResponse | null | undefined,
  config: AdEngineConfig = DEFAULT_AD_CONFIG,
): ResolvedAd | null {
  if (isPro(entitlement)) return null;
  if (placement?.fill === "empty") return null;
  if (placement?.creative && (placement.fill === "direct" || placement.fill === "network")) {
    const summit = placement.creative;
    const creative: AdCreative = {
      id: summit.id,
      slot: slotId,
      kicker: `${placement.fill === "direct" ? "Direct" : "Network"} · ${summit.advertiser}`,
      title: summit.headline,
      body: summit.body,
      cta: summit.cta,
      destination: "noic-home",
      campaign: summit.id,
      accent: "#c9a227",
    };
    const link: RoutedLink = {
      ...routeAffiliate({
        destination: "noic-home",
        slot: slotId,
        campaign: summit.id,
      }),
      url: summit.destinationUrl,
      label: summit.advertiser,
    };
    return { creative, label: "Sponsored", link };
  }
  return resolveSlot(slotId, entitlement, config);
}

export function sponsoredLabel(): "Sponsored" {
  return "Sponsored";
}
