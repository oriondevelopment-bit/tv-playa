import { NOIC_PUBLIC_URL } from "./brand";

export type AffiliateDestination =
  | "noic-book"
  | "noic-book-vol1"
  | "noic-book-vol2"
  | "noic-book-set"
  | "noic-app"
  | "noic-home"
  | "shopping-water"
  | "shopping-first-aid"
  | "shopping-go-bag"
  | "show-deep-link";

export interface AffiliateIntent {
  destination: AffiliateDestination;
  slot?: string;
  campaign?: string;
  contentId?: string;
  query?: string;
}

export interface RoutedLink {
  url: string;
  label: string;
  disclosure: string;
  destination: AffiliateDestination;
}

const DESTINATIONS: Record<Exclude<AffiliateDestination, "show-deep-link">, { url: string; label: string }> = {
  "noic-book": { url: NOIC_PUBLIC_URL, label: "No One Is Coming · book" },
  "noic-book-vol1": { url: NOIC_PUBLIC_URL, label: "No One Is Coming · book" },
  "noic-book-vol2": { url: NOIC_PUBLIC_URL, label: "No One Is Coming · book" },
  "noic-book-set": { url: NOIC_PUBLIC_URL, label: "No One Is Coming · book" },
  "noic-app": { url: NOIC_PUBLIC_URL, label: "No One Is Coming app" },
  "noic-home": { url: NOIC_PUBLIC_URL, label: "noicsurvival.com" },
  "shopping-water": { url: NOIC_PUBLIC_URL, label: "Water & storage checklist" },
  "shopping-first-aid": { url: NOIC_PUBLIC_URL, label: "First Aid topics from the book" },
  "shopping-go-bag": { url: NOIC_PUBLIC_URL, label: "Go-bag checklist" },
};

export function routeAffiliate(intent: AffiliateIntent): RoutedLink {
  if (intent.destination === "show-deep-link") {
    const url = new URL(NOIC_PUBLIC_URL);
    applyCampaign(url, intent);
    if (intent.contentId) url.searchParams.set("watch", intent.contentId);
    return {
      url: url.toString(),
      label: "Open on your phone",
      disclosure: "Affiliate link",
      destination: intent.destination,
    };
  }

  const dest = DESTINATIONS[intent.destination];
  const url = new URL(dest.url);
  applyCampaign(url, intent);
  if (intent.query) url.searchParams.set("q", intent.query);
  return {
    url: url.toString(),
    label: dest.label,
    disclosure: "Affiliate link · NOIC Survival LLC",
    destination: intent.destination,
  };
}

function applyCampaign(url: URL, intent: AffiliateIntent): void {
  url.searchParams.set("utm_source", "tvplaya");
  url.searchParams.set("utm_medium", intent.slot ?? "in_app");
  url.searchParams.set("utm_campaign", intent.campaign ?? "house");
  url.searchParams.set("ref", "tvplaya");
}

export function shoppingForQuery(query: string): AffiliateIntent {
  const q = query.toLowerCase();
  if (/(water|filter|storage)/.test(q)) return { destination: "shopping-water", campaign: "assistant" };
  if (/(aid|med|first aid|bandage)/.test(q)) return { destination: "shopping-first-aid", campaign: "assistant" };
  if (/(bag|bug.?out|go-bag|gobag)/.test(q)) return { destination: "shopping-go-bag", campaign: "assistant" };
  if (/(app|radar|android)/.test(q)) return { destination: "noic-app", campaign: "assistant" };
  if (/(book|survival|no one is coming|bug.?in|bug.?out)/.test(q)) {
    return { destination: "noic-book", campaign: "assistant" };
  }
  return { destination: "noic-home", campaign: "assistant" };
}
