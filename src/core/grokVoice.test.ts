import { describe, expect, it } from "vitest";
import {
  DEFAULT_GROK_VOICE,
  GROK_VOICES,
  createGrokRealtimeAdapter,
  createSpeechSynthesisAdapter,
  loadGrokVoice,
  previewLine,
  saveGrokVoice,
  voiceById,
} from "./grokVoice";
import { MemoryStore } from "./storage";

describe("Grok voice selector", () => {
  it("ships Ara, Rex, Sal, Eve, and Leo with personality tags", () => {
    expect(GROK_VOICES.map((voice) => `${voice.name}:${voice.tag}`)).toEqual([
      "Ara:Warm",
      "Rex:Crisp",
      "Sal:Calm",
      "Eve:Energetic",
      "Leo:Deep",
    ]);
    expect(DEFAULT_GROK_VOICE.name).toBe("Ara");
  });

  it("persists the chosen voice in local storage", () => {
    const store = new MemoryStore();
    expect(loadGrokVoice(store).id).toBe("ara");
    const rex = voiceById("rex");
    saveGrokVoice(store, rex);
    expect(loadGrokVoice(store).name).toBe("Rex");
  });

  it("falls unknown ids back to Ara and keeps a Grok Realtime adapter seam", () => {
    expect(voiceById("unknown").id).toBe("ara");
    expect(previewLine(voiceById("leo"))).toMatch(/Leo/);
    expect(previewLine(voiceById("leo"))).toMatch(/Powered by Grok/);
    expect(createSpeechSynthesisAdapter().kind).toBe("speech-synthesis");
    expect(createGrokRealtimeAdapter().kind).toBe("grok-realtime");
  });
});
