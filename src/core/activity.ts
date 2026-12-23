import { readJson, writeJson, type KeyValueStore } from "./storage";

export const ACTIVITY_KEY = "tvplaya.activity";

export type ActivityKind = "watch" | "block" | "launch" | "assistant" | "scan";

export interface ActivityEvent {
  id: string;
  at: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  wouldAlert: boolean;
}

export const DEFAULT_ACTIVITY: ActivityEvent[] = [
  {
    id: "seed-1",
    at: "2026-12-22T02:11:00.000Z",
    kind: "watch",
    title: "The Chosen",
    detail: "Resumed on Angel Studios · S4 E4",
    wouldAlert: false,
  },
  {
    id: "seed-2",
    at: "2026-12-21T04:40:00.000Z",
    kind: "block",
    title: "Quiet hours",
    detail: "Launch of Reacher paused — bedtime is 21:00–07:00",
    wouldAlert: true,
  },
  {
    id: "seed-3",
    at: "2026-12-20T18:12:00.000Z",
    kind: "watch",
    title: "Bluey",
    detail: "Started on Disney+ · kids profile",
    wouldAlert: false,
  },
];

export function loadActivity(store: KeyValueStore): ActivityEvent[] {
  return readJson<ActivityEvent[]>(store, ACTIVITY_KEY, DEFAULT_ACTIVITY);
}

export function saveActivity(store: KeyValueStore, events: ActivityEvent[]): void {
  writeJson(store, ACTIVITY_KEY, events.slice(0, 40));
}

export function appendActivity(events: ActivityEvent[], event: Omit<ActivityEvent, "id">): ActivityEvent[] {
  const next: ActivityEvent = { ...event, id: `${event.at}-${event.kind}` };
  return [next, ...events].slice(0, 40);
}

export interface AlertPreview {
  headline: string;
  body: string;
  phone: string;
  watch: string;
  live: boolean;
}

export function alertPreviewFor(event: ActivityEvent, live: boolean): AlertPreview {
  const headline = live ? "Nanny alert sent" : "Nanny alert preview";
  const body = `${event.title}: ${event.detail}`;
  return {
    headline,
    body,
    phone: live
      ? "Would ping the paired iPhone / Android lock screen now."
      : "Pro / Family Pass would ping the paired phone. This is a preview.",
    watch: live
      ? "Would tap the Apple Watch / Wear OS complication with a haptic."
      : "Pro / Family Pass would tap the watch. Enable demo Pro to simulate live send.",
    live,
  };
}
