import { readJson, writeJson, type KeyValueStore } from "./storage";

export const CONSENT_KEY = "tvplaya.consent";
export const VOICE_MODE_KEY = "tvplaya.voiceMode";

export type ConsentToggleKey = "personalizedAds" | "tasteProfiling" | "demographics" | "coarseLocation";

export interface ConsentState {
  version: number;
  personalizedAds: boolean;
  tasteProfiling: boolean;
  demographics: boolean;
  coarseLocation: boolean;
  updatedAt: string;
}

export const DEFAULT_CONSENT: ConsentState = {
  version: 1,
  personalizedAds: false,
  tasteProfiling: false,
  demographics: false,
  coarseLocation: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

export function loadConsent(store: KeyValueStore): ConsentState {
  const loaded = readJson<Partial<ConsentState>>(store, CONSENT_KEY, DEFAULT_CONSENT);
  return { ...DEFAULT_CONSENT, ...loaded, version: loaded.version ?? DEFAULT_CONSENT.version };
}

export function saveConsent(store: KeyValueStore, state: ConsentState): void {
  writeJson(store, CONSENT_KEY, state);
}

export function toggleConsent(state: ConsentState, key: ConsentToggleKey, now = new Date().toISOString()): ConsentState {
  return { ...state, [key]: !state[key], updatedAt: now };
}

export function loadVoiceMode(store: KeyValueStore): boolean {
  return readJson<boolean>(store, VOICE_MODE_KEY, false);
}

export function saveVoiceMode(store: KeyValueStore, on: boolean): void {
  writeJson(store, VOICE_MODE_KEY, on);
}
