import type { PlacementDecision } from "../services/summitContract";
import { NOIC_PUBLIC_URL } from "./brand";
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
    id: "house-hud-banner",
    slot: "home-hero",
    kicker: "House · NOIC Survival LLC",
    title: "No One Is Coming — Book + Off-Grid App",
    body: "Real survival manuals, offline maps, Radar, and off-grid mesh comms in one system.",
    cta: "Explore at noicsurvival.com",
    destination: "noic-home",
    campaign: "house-hud-banner",
    accent: "#c9a227",
  },
  {
    id: "house-app",
    slot: "ambient-idle",
    kicker: "House · NOIC Survival LLC",
    title: "Stay Ready & Connected Off-Grid",
    body: "Offline maps, Radar survival guidance, and encrypted Chat & Mesh (online + off-grid Bluetooth/LoRa). Start with Free Basics Mode — no login required.",
    cta: "Get the App → noicsurvival.com",
    destination: "noic-app",
    campaign: "house-app",
    accent: "#d97706",
  },
  {
    id: "house-book",
    slot: "scan-card",
    kicker: "House · NOIC Survival LLC",
    title: "When the Grid Goes Down, No One Is Coming",
    body: "Nearly 800 pages of real-world survival, plus 1 year of the off-grid app, Radar, and Atas Dispatch included with the paperback.",
    cta: "Get the Book → noicsurvival.com",
    destination: "noic-book",
    campaign: "house-book",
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
 * Native Sponsored fill. The TV client consumes a PlacementDecision from
 * TV Playa's backend (never from Summit directly). Family-safe mode forces
 * contextual / house creatives.
 */
export function fillNativeSlot(
  slotId: AdSlotId,
  entitlement: EntitlementState,
  decision: PlacementDecision | null | undefined,
  config: AdEngineConfig = DEFAULT_AD_CONFIG,
): ResolvedAd | null {
  if (isPro(entitlement)) return null;
  if (decision?.fill === "empty") return null;
  const family = Boolean(decision?.family_safe_mode);
  const personalized = decision?.fill === "direct" || decision?.fill === "network";
  if (decision?.creative && personalized && !family) {
    const summit = decision.creative;
    const creative: AdCreative = {
      id: summit.id,
      slot: slotId,
      kicker: `${decision.fill === "direct" ? "Direct" : "Network"} · ${summit.advertiser}`,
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
      url: summit.destination_url || NOIC_PUBLIC_URL,
      label: summit.advertiser,
    };
    return { creative, label: summit.disclosure_label, link };
  }
  return resolveSlot(slotId, entitlement, config);
}

export function sponsoredLabel(): "Sponsored" {
  return "Sponsored";
}
