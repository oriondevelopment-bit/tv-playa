import type { AgeRating, GenreId, StreamingAppId, Title } from "./catalog";
import { RATING_RANK } from "./catalog";
import { readJson, writeJson, type KeyValueStore } from "./storage";

export const PARENTAL_KEY = "tvplaya.parental";
export const DEMO_PIN = "0000";

export interface QuietHours {
  start: string;
  end: string;
  enabled: boolean;
}

export interface ParentalSettings {
  pin: string;
  ratingCeiling: AgeRating;
  quietHours: QuietHours;
  blockedGenres: GenreId[];
  blockedApps: StreamingAppId[];
}

export const DEFAULT_PARENTAL: ParentalSettings = {
  pin: DEMO_PIN,
  ratingCeiling: "TV-14",
  quietHours: { start: "21:00", end: "07:00", enabled: true },
  blockedGenres: [],
  blockedApps: [],
};

export function loadParental(store: KeyValueStore): ParentalSettings {
  const loaded = readJson<ParentalSettings>(store, PARENTAL_KEY, DEFAULT_PARENTAL);
  return {
    ...DEFAULT_PARENTAL,
    ...loaded,
    quietHours: { ...DEFAULT_PARENTAL.quietHours, ...loaded.quietHours },
    blockedGenres: loaded.blockedGenres ?? [],
    blockedApps: loaded.blockedApps ?? [],
  };
}

export function saveParental(store: KeyValueStore, settings: ParentalSettings): void {
  writeJson(store, PARENTAL_KEY, settings);
}

export function pinMatches(settings: ParentalSettings, attempt: string): boolean {
  return attempt === settings.pin && attempt.length === 4;
}

export function isWithinQuietHours(hours: QuietHours, now = new Date()): boolean {
  if (!hours.enabled) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  const start = parseHhMm(hours.start);
  const end = parseHhMm(hours.end);
  if (start === end) return true;
  if (start < end) return current >= start && current < end;
  return current >= start || current < end;
}

export function parseHhMm(value: string): number {
  const [h, m] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return (h as number) * 60 + (m as number);
}

export type BlockReason = "rating" | "genre" | "app" | "quiet-hours";

export interface PolicyDecision {
  allowed: boolean;
  reasons: BlockReason[];
}

export function evaluateTitle(
  title: Title,
  settings: ParentalSettings,
  now = new Date(),
): PolicyDecision {
  const reasons: BlockReason[] = [];
  if (RATING_RANK[title.rating] > RATING_RANK[settings.ratingCeiling]) reasons.push("rating");
  if (settings.blockedGenres.includes(title.genre)) reasons.push("genre");
  if (settings.blockedApps.includes(title.app)) reasons.push("app");
  if (isWithinQuietHours(settings.quietHours, now)) reasons.push("quiet-hours");
  return { allowed: reasons.length === 0, reasons };
}

export function filterTitles(titles: Title[], settings: ParentalSettings, now = new Date()): Title[] {
  return titles.filter((title) => {
    const decision = evaluateTitle(title, settings, now);
    return !decision.reasons.includes("rating") && !decision.reasons.includes("genre") && !decision.reasons.includes("app");
  });
}

export function describeReasons(reasons: BlockReason[]): string {
  const labels: Record<BlockReason, string> = {
    rating: "above the age-rating ceiling",
    genre: "in a blocked genre",
    app: "in a blocked app",
    "quiet-hours": "during bedtime / quiet hours",
  };
  return reasons.map((reason) => labels[reason]).join(", ");
}

export const RATING_OPTIONS: AgeRating[] = ["TV-Y", "TV-G", "TV-PG", "TV-14", "TV-MA"];
