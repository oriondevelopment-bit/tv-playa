import { describe, expect, it } from "vitest";
import { MemoryStore } from "./storage";
import {
  GROK_REALTIME_PATH,
  loadPairing,
  micSourceBadge,
  pairingModules,
  pairingUrl,
  randomPairingCode,
  savePairing,
} from "./pairing";

describe("QR / Wi-Fi voice relay pairing", () => {
  it("issues a 6-character code and QR modules without Bluetooth", () => {
    const code = randomPairingCode(42);
    expect(code).toHaveLength(6);
    expect(GROK_REALTIME_PATH).toBe("/v1/realtime");
    expect(pairingUrl(code)).toContain(code);
    const modules = pairingModules(pairingUrl(code));
    expect(modules).toHaveLength(21);
    expect(modules[0]?.[0]).toBe(true);
  });

  it("persists a phone relay badge", () => {
    const store = new MemoryStore();
    const loaded = loadPairing(store);
    expect(micSourceBadge(loaded)).toMatch(/Unpaired/);
    savePairing(store, { ...loaded, paired: true, source: "phone" });
    expect(micSourceBadge(loadPairing(store))).toBe("Phone Relay · Wi-Fi");
  });
});
