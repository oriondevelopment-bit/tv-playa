import type { StreamingAppId, Title } from "../core/catalog";

export interface StreamingApp {
  id: StreamingAppId;
  name: string;
  tizenAppIds: string[];
  webUrl: string;
  deepLink: (contentId: string) => string;
}

export const STREAMING_APPS: Record<StreamingAppId, StreamingApp> = {
  prime: {
    id: "prime",
    name: "Amazon Prime Video",
    tizenAppIds: ["3201910019365", "3201512006785"],
    webUrl: "https://www.primevideo.com",
    deepLink: (id) => `https://www.primevideo.com/detail/${encodeURIComponent(id)}`,
  },
  netflix: {
    id: "netflix",
    name: "Netflix",
    tizenAppIds: ["3201907018807", "11101200001"],
    webUrl: "https://www.netflix.com",
    deepLink: (id) => `https://www.netflix.com/watch/${encodeURIComponent(id)}`,
  },
  hulu: {
    id: "hulu",
    name: "Hulu",
    tizenAppIds: ["3201907018784", "3201601007230"],
    webUrl: "https://www.hulu.com",
    deepLink: (id) => `https://www.hulu.com/watch/${encodeURIComponent(id)}`,
  },
  appletv: {
    id: "appletv",
    name: "Apple TV",
    tizenAppIds: ["3201807016597"],
    webUrl: "https://tv.apple.com",
    deepLink: (id) => `https://tv.apple.com/show/${encodeURIComponent(id)}`,
  },
  angel: {
    id: "angel",
    name: "Angel Studios",
    tizenAppIds: ["3202203028782"],
    webUrl: "https://www.angel.com",
    deepLink: (id) => `https://www.angel.com/watch/${encodeURIComponent(id)}`,
  },
  disney: {
    id: "disney",
    name: "Disney+",
    tizenAppIds: ["3201901017640"],
    webUrl: "https://www.disneyplus.com",
    deepLink: (id) => `https://www.disneyplus.com/play/${encodeURIComponent(id)}`,
  },
  max: {
    id: "max",
    name: "Max",
    tizenAppIds: ["3201601007230", "3202110024907"],
    webUrl: "https://play.max.com",
    deepLink: (id) => `https://play.max.com/show/${encodeURIComponent(id)}`,
  },
  paramount: {
    id: "paramount",
    name: "Paramount+",
    tizenAppIds: ["3201710015037"],
    webUrl: "https://www.paramountplus.com",
    deepLink: (id) => `https://www.paramountplus.com/shows/${encodeURIComponent(id)}`,
  },
  youtube: {
    id: "youtube",
    name: "YouTube",
    tizenAppIds: ["111299001912"],
    webUrl: "https://www.youtube.com",
    deepLink: (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
  },
};

export function appName(id: StreamingAppId): string {
  return STREAMING_APPS[id].name;
}

export function launchLabel(title: Title): string {
  return `Resume on ${appName(title.app)}`;
}
