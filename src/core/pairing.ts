import { readJson, writeJson, type KeyValueStore } from "./storage";
import { NOIC_PUBLIC_URL } from "./brand";

export const PAIRING_KEY = "tvplaya.pairing";
export const MINIMAL_HUD_KEY = "tvplaya.minimalHud";
export const GROK_REALTIME_PATH = "/v1/realtime";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface PairingState {
  code: string;
  paired: boolean;
  source: "unpaired" | "phone" | "watch";
}

export function randomPairingCode(now = Date.now()): string {
  let seed = now ^ 0x9e3779b9;
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    code += CODE_ALPHABET[seed % CODE_ALPHABET.length] ?? "A";
  }
  return code;
}

export function pairingUrl(code: string): string {
  return `${NOIC_PUBLIC_URL}/playa/pair?code=${encodeURIComponent(code)}`;
}

export function loadPairing(store: KeyValueStore): PairingState {
  const loaded = readJson<PairingState>(store, PAIRING_KEY, {
    code: "",
    paired: false,
    source: "unpaired",
  });
  const code = loaded.code && loaded.code.length === 6 ? loaded.code : randomPairingCode();
  const next = { ...loaded, code };
  if (next.code !== loaded.code) savePairing(store, next);
  return next;
}

export function savePairing(store: KeyValueStore, state: PairingState): void {
  writeJson(store, PAIRING_KEY, state);
}

export function micSourceBadge(state: PairingState): string {
  if (state.source === "watch" && state.paired) return "Watch Relay · Wi-Fi";
  if (state.paired) return "Phone Relay · Wi-Fi";
  return "Unpaired · Pair mic";
}

export function loadMinimalHud(store: KeyValueStore): boolean {
  return readJson<boolean>(store, MINIMAL_HUD_KEY, false);
}

export function saveMinimalHud(store: KeyValueStore, on: boolean): void {
  writeJson(store, MINIMAL_HUD_KEY, on);
}

/** Deterministic 21×21 QR-like module matrix (finder patterns + payload bits). */
export function pairingModules(payload: string, size = 21): boolean[][] {
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => false));
  placeFinder(grid, 0, 0);
  placeFinder(grid, size - 7, 0);
  placeFinder(grid, 0, size - 7);
  for (let i = 8; i < size - 8; i += 1) {
    grid[6]![i] = i % 2 === 0;
    grid[i]![6] = i % 2 === 0;
  }
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (reserved(x, y, size)) continue;
      hash = Math.imul(hash ^ (x * 73 + y * 19 + payload.length), 16777619);
      grid[y]![x] = (hash >>> (x % 16)) % 2 === 0;
    }
  }
  return grid;
}

function reserved(x: number, y: number, size: number): boolean {
  const inFinder = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
  return inFinder(0, 0) || inFinder(size - 7, 0) || inFinder(0, size - 7) || y === 6 || x === 6;
}

function placeFinder(grid: boolean[][], ox: number, oy: number): void {
  for (let y = 0; y < 7; y += 1) {
    for (let x = 0; x < 7; x += 1) {
      const edge = x === 0 || y === 0 || x === 6 || y === 6;
      const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      grid[oy + y]![ox + x] = edge || core;
    }
  }
}
