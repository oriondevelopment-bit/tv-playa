import { readJson, writeJson, type KeyValueStore } from "./storage";

export const CONSENT_KEY = "tvplaya.consent";
export const VOICE_MODE_KEY = "tvplaya.voiceMode";

export interface ConsentState {
  personalizedAds: boolean;
  analytics: boolean;
  profiling: boolean;
  updatedAt: string;
}

export const DEFAULT_CONSENT: ConsentState = {
  personalizedAds: false,
  analytics: false,
  profiling: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

export function loadConsent(store: KeyValueStore): ConsentState {
  return { ...DEFAULT_CONSENT, ...readJson<ConsentState>(store, CONSENT_KEY, DEFAULT_CONSENT) };
}

export function saveConsent(store: KeyValueStore, state: ConsentState): void {
  writeJson(store, CONSENT_KEY, state);
}

export function toggleConsent(
  state: ConsentState,
  key: "personalizedAds" | "analytics" | "profiling",
  now = new Date().toISOString(),
): ConsentState {
  return { ...state, [key]: !state[key], updatedAt: now };
}

export function loadVoiceMode(store: KeyValueStore): boolean {
  return readJson<boolean>(store, VOICE_MODE_KEY, false);
}

export function saveVoiceMode(store: KeyValueStore, on: boolean): void {
  writeJson(store, VOICE_MODE_KEY, on);
}
