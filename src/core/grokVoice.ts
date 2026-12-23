import { readJson, writeJson, type KeyValueStore } from "./storage";

export const GROK_VOICE_KEY = "tvplaya.grokVoice";

export type GrokVoiceId = "ara" | "rex" | "sal" | "eve" | "leo";

export interface GrokVoice {
  id: GrokVoiceId;
  name: string;
  tag: "Warm" | "Crisp" | "Calm" | "Energetic" | "Deep";
  /** Speech-synthesis fallback knobs. Realtime API ignores these. */
  pitch: number;
  rate: number;
}

export const GROK_VOICES: GrokVoice[] = [
  { id: "ara", name: "Ara", tag: "Warm", pitch: 1.18, rate: 1.0 },
  { id: "rex", name: "Rex", tag: "Crisp", pitch: 0.82, rate: 1.06 },
  { id: "sal", name: "Sal", tag: "Calm", pitch: 1.0, rate: 0.9 },
  { id: "eve", name: "Eve", tag: "Energetic", pitch: 1.28, rate: 1.14 },
  { id: "leo", name: "Leo", tag: "Deep", pitch: 0.68, rate: 0.94 },
];

export const DEFAULT_GROK_VOICE = GROK_VOICES[0]!;

export interface GrokRealtimeVoiceAdapter {
  readonly kind: "speech-synthesis" | "grok-realtime";
  preview(voice: GrokVoice): Promise<string>;
  speak(text: string, voice: GrokVoice): Promise<string>;
}

export function voiceById(id: string): GrokVoice {
  return GROK_VOICES.find((voice) => voice.id === id) ?? DEFAULT_GROK_VOICE;
}

export function loadGrokVoice(store: KeyValueStore): GrokVoice {
  const id = readJson<string>(store, GROK_VOICE_KEY, DEFAULT_GROK_VOICE.id);
  return voiceById(id);
}

export function saveGrokVoice(store: KeyValueStore, voice: GrokVoice): void {
  writeJson(store, GROK_VOICE_KEY, voice.id);
}

export function previewLine(voice: GrokVoice): string {
  return `Hi, I'm ${voice.name}. ${voice.tag}. Super intelligence, not just AI. Powered by Grok.`;
}

/**
 * Browser / Tizen fallback. Swap for createGrokRealtimeAdapter when the
 * xAI Grok Realtime Voice API credential is present.
 */
export function createSpeechSynthesisAdapter(): GrokRealtimeVoiceAdapter {
  return {
    kind: "speech-synthesis",
    preview: (voice) => speakWithSynthesis(previewLine(voice), voice),
    speak: (text, voice) => speakWithSynthesis(text, voice),
  };
}

/** Seam for the live xAI Grok Realtime Voice API. Falls back to synthesis in this MVP. */
export function createGrokRealtimeAdapter(_config: { endpoint?: string } = {}): GrokRealtimeVoiceAdapter {
  const fallback = createSpeechSynthesisAdapter();
  return {
    kind: "grok-realtime",
    preview: fallback.preview,
    speak: fallback.speak,
  };
}

export function speakWithSynthesis(text: string, voice: GrokVoice): Promise<string> {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    return Promise.resolve("silent");
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = (status: string) => {
      if (settled) return;
      settled = true;
      resolve(status);
    };
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = voice.pitch;
    utterance.rate = voice.rate;
    utterance.onend = () => done("spoken");
    utterance.onerror = () => done("error");
    synth.speak(utterance);
    window.setTimeout(() => done("spoken"), 80);
  });
}
