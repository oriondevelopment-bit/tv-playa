import { TITLES, titleById, type Title } from "./catalog";
import { readJson, writeJson, type KeyValueStore } from "./storage";

export const CONTINUE_KEY = "tvplaya.continue";

export interface ContinueItem {
  titleId: string;
  progress: number;
  minutesLeft: number;
  updatedAt: string;
  episodeLabel: string;
}

export const DEFAULT_CONTINUE: ContinueItem[] = [
  {
    titleId: "the-chosen",
    progress: 0.62,
    minutesLeft: 20,
    updatedAt: "2026-12-22T02:11:00.000Z",
    episodeLabel: "S4 · E4",
  },
  {
    titleId: "reacher",
    progress: 0.41,
    minutesLeft: 28,
    updatedAt: "2026-12-21T04:02:00.000Z",
    episodeLabel: "S3 · E2",
  },
  {
    titleId: "the-bear",
    progress: 0.88,
    minutesLeft: 4,
    updatedAt: "2026-12-20T01:40:00.000Z",
    episodeLabel: "S3 · E8",
  },
  {
    titleId: "slow-horses",
    progress: 0.15,
    minutesLeft: 38,
    updatedAt: "2026-12-19T23:10:00.000Z",
    episodeLabel: "S4 · E1",
  },
  {
    titleId: "stranger-things",
    progress: 0.53,
    minutesLeft: 24,
    updatedAt: "2026-12-18T03:22:00.000Z",
    episodeLabel: "S4 · E7",
  },
  {
    titleId: "bluey",
    progress: 0.2,
    minutesLeft: 6,
    updatedAt: "2026-12-18T16:05:00.000Z",
    episodeLabel: "S3 · Keepy Uppy",
  },
  {
    titleId: "the-wild-robot",
    progress: 0.34,
    minutesLeft: 67,
    updatedAt: "2026-12-17T20:12:00.000Z",
    episodeLabel: "Resume",
  },
  {
    titleId: "skeleton-crew",
    progress: 0.47,
    minutesLeft: 21,
    updatedAt: "2026-12-16T19:40:00.000Z",
    episodeLabel: "S1 · E4",
  },
];

export interface HydratedContinue extends ContinueItem {
  title: Title;
}

export function loadContinueWatching(store: KeyValueStore): ContinueItem[] {
  const items = readJson<ContinueItem[]>(store, CONTINUE_KEY, DEFAULT_CONTINUE);
  return items.filter((item) => Boolean(titleById(item.titleId)));
}

export function saveContinueWatching(store: KeyValueStore, items: ContinueItem[]): void {
  writeJson(store, CONTINUE_KEY, items);
}

export function hydrateContinue(items: ContinueItem[]): HydratedContinue[] {
  return items
    .map((item) => {
      const title = titleById(item.titleId);
      return title ? { ...item, title } : null;
    })
    .filter((item): item is HydratedContinue => Boolean(item))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function markProgress(
  items: ContinueItem[],
  titleId: string,
  progress: number,
  now = new Date().toISOString(),
): ContinueItem[] {
  const title = titleById(titleId);
  const minutesLeft = title ? Math.max(1, Math.round(title.minutes * (1 - progress))) : 10;
  const next: ContinueItem = {
    titleId,
    progress,
    minutesLeft,
    updatedAt: now,
    episodeLabel: items.find((item) => item.titleId === titleId)?.episodeLabel ?? "Resume",
  };
  return [next, ...items.filter((item) => item.titleId !== titleId)];
}

export function lastWatchedTitle(items: ContinueItem[]): Title | undefined {
  const hydrated = hydrateContinue(items);
  return hydrated[0]?.title ?? TITLES[0];
}
