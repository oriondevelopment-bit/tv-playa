import {
  adviseNetwork,
  adviseStorage,
  mockDiagnostics,
  mockStorage,
  type NetworkReport,
  type StorageReport,
  type TvDiagnostics,
} from "../core/health";
import { STREAMING_APPS } from "./apps";
import type { AppLaunchRequest, AppLaunchResult, PlatformAdapter } from "./types";

interface TizenTvInputDevice {
  registerKey(keyName: string): void;
  registerKeyBatch?(keyNames: string[]): void;
}

interface TizenApplication {
  launch(id: string, success?: () => void, error?: (err: { message?: string }) => void): void;
  getCurrentApplication(): { exit(): void; appInfo: { id: string } };
}

interface TizenSystemInfo {
  getPropertyValue(
    property: string,
    success: (value: Record<string, unknown>) => void,
    error?: (err: { message?: string }) => void,
  ): void;
}

interface TizenNamespace {
  tvinputdevice?: TizenTvInputDevice;
  application?: TizenApplication;
  systeminfo?: TizenSystemInfo;
}

interface WebApisProductInfo {
  getModel?: () => string;
  getFirmware?: () => string;
  getDuid?: () => string;
  getRealModel?: () => string;
  getVersion?: () => string;
}

interface WebApisNetwork {
  isConnectedToGateway?: () => boolean;
  getIp?: () => string;
  getGateway?: () => string;
  getDns?: () => string;
  getActiveConnectionType?: () => number | string;
}

interface WebApisNamespace {
  productinfo?: WebApisProductInfo;
  network?: WebApisNetwork;
}

declare global {
  interface Window {
    tizen?: TizenNamespace;
    webapis?: WebApisNamespace;
  }
}

const EXTRA_KEYS = [
  "MediaPlay",
  "MediaPause",
  "MediaPlayPause",
  "MediaStop",
  "MediaFastForward",
  "MediaRewind",
  "ColorF0Red",
  "ColorF1Green",
  "ColorF2Yellow",
  "ColorF3Blue",
  "Exit",
];

export function isTizenRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(window.tizen) || /Tizen/i.test(navigator.userAgent);
}

export function createTizenAdapter(fallback: PlatformAdapter): PlatformAdapter {
  return {
    id: "tizen",
    name: "Samsung Tizen",
    isNative: Boolean(typeof window !== "undefined" && window.tizen),
    registerRemoteKeys() {
      const input = window.tizen?.tvinputdevice;
      if (!input) {
        fallback.registerRemoteKeys();
        return;
      }
      try {
        if (typeof input.registerKeyBatch === "function") {
          input.registerKeyBatch(EXTRA_KEYS);
        } else {
          EXTRA_KEYS.forEach((key) => input.registerKey(key));
        }
      } catch {
        EXTRA_KEYS.forEach((key) => {
          try {
            input.registerKey(key);
          } catch {
            /* key already registered or unsupported on this year */
          }
        });
      }
    },
    async launchApp(request: AppLaunchRequest): Promise<AppLaunchResult> {
      const app = STREAMING_APPS[request.app];
      const native = window.tizen?.application;
      if (!native) return fallback.launchApp(request);
      const ids = app.tizenAppIds;
      for (const id of ids) {
        const launched = await tryLaunch(native, id);
        if (launched) {
          return {
            ok: true,
            mode: "native",
            target: id,
            message: `Launching ${app.name} on this Samsung TV.`,
          };
        }
      }
      return {
        ok: false,
        mode: "native",
        target: app.webUrl,
        message: `${app.name} did not accept a launch. Open it from Smart Hub, then return to TV Playa.`,
      };
    },
    async getDiagnostics(): Promise<TvDiagnostics> {
      const product = window.webapis?.productinfo;
      if (!product) return fallback.getDiagnostics();
      const model = safe(() => product.getRealModel?.() || product.getModel?.()) ?? mockDiagnostics().model;
      const firmware = safe(() => product.getFirmware?.()) ?? mockDiagnostics().firmware;
      const duid = safe(() => product.getDuid?.()) ?? "unknown";
      return {
        brand: "Samsung",
        model,
        firmware,
        tizenVersion: readTizenVersion(),
        duidRedacted: redact(duid),
        resolution: window.screen ? `${window.screen.width}×${window.screen.height}` : "3840×2160",
        panel: "Samsung TV panel",
        uptimeHours: 0,
        native: true,
      };
    },
    async getStorageHealth(): Promise<StorageReport> {
      const system = window.tizen?.systeminfo;
      if (!system) return fallback.getStorageHealth();
      const units = await getProperty(system, "STORAGE");
      const storageUnits = asArray(units?.units);
      const volumes = storageUnits.map((unit, index) => {
        const capacity = Number(unit.capacity ?? 0) / 1024 ** 3;
        const available = Number(unit.availableCapacity ?? 0) / 1024 ** 3;
        return {
          id: String(unit.type ?? `vol-${index}`),
          label: String(unit.type ?? `Volume ${index + 1}`),
          totalGb: round1(capacity),
          usedGb: round1(Math.max(0, capacity - available)),
        };
      });
      return adviseStorage({
        volumes: volumes.length ? volumes : mockStorage().volumes,
        cacheGb: 1.6,
        thumbnailGb: 0.3,
        leftoverInstallsGb: 0.4,
        advice: [],
      });
    },
    async getNetworkHealth(): Promise<NetworkReport> {
      const network = window.webapis?.network;
      if (!network) return fallback.getNetworkHealth();
      const connected = safe(() => network.isConnectedToGateway?.()) ?? true;
      return adviseNetwork({
        connected,
        type: String(safe(() => network.getActiveConnectionType?.()) ?? "Unknown"),
        ip: safe(() => network.getIp?.()) ?? "0.0.0.0",
        gateway: safe(() => network.getGateway?.()) ?? "0.0.0.0",
        dns: safe(() => network.getDns?.()) ?? "0.0.0.0",
        internet: connected,
        advice: [],
      });
    },
    async getSecuritySnapshot() {
      return {
        unknownApps: 0,
        lastScanHours: 1,
        developerMode: true,
        autoUpdate: true,
      };
    },
    exitApp() {
      try {
        window.tizen?.application?.getCurrentApplication().exit();
      } catch {
        fallback.exitApp();
      }
    },
  };
}

function tryLaunch(native: TizenApplication, id: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      native.launch(
        id,
        () => resolve(true),
        () => resolve(false),
      );
    } catch {
      resolve(false);
    }
  });
}

function getProperty(system: TizenSystemInfo, name: string): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    try {
      system.getPropertyValue(name, (value) => resolve(value), () => resolve(null));
    } catch {
      resolve(null);
    }
  });
}

function asArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

function safe<T>(fn: () => T | undefined): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

function redact(value: string): string {
  if (value.length < 6) return "••••";
  return `${value.slice(0, 4)}-••••-${value.slice(-4)}`;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function readTizenVersion(): string {
  const match = /Tizen\s+([\d.]+)/i.exec(navigator.userAgent);
  return match?.[1] ?? "5.5+";
}
