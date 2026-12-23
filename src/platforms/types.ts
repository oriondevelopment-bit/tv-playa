import type { StreamingAppId } from "../core/catalog";
import type { NetworkReport, StorageReport, TvDiagnostics } from "../core/health";

export type PlatformId = "tizen" | "browser" | "webos" | "vizio" | "androidtv" | "roku" | "firetv";

export interface AppLaunchRequest {
  app: StreamingAppId;
  contentId?: string;
  titleName?: string;
}

export interface AppLaunchResult {
  ok: boolean;
  mode: "native" | "mock";
  target: string;
  message: string;
}

export interface PlatformAdapter {
  id: PlatformId;
  name: string;
  isNative: boolean;
  registerRemoteKeys(): void;
  launchApp(request: AppLaunchRequest): Promise<AppLaunchResult>;
  getDiagnostics(): Promise<TvDiagnostics>;
  getStorageHealth(): Promise<StorageReport>;
  getNetworkHealth(): Promise<NetworkReport>;
  getSecuritySnapshot(): Promise<{ unknownApps: number; lastScanHours: number; developerMode: boolean; autoUpdate: boolean }>;
  exitApp(): void;
}

export const TIZEN_RETURN = 10009;
export const TIZEN_EXIT = 10182;
