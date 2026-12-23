import { hygieneFindings, mockDiagnostics, mockNetwork, mockStorage } from "../core/health";
import { STREAMING_APPS } from "./apps";
import type { AppLaunchRequest, AppLaunchResult, PlatformAdapter } from "./types";

export function createBrowserAdapter(): PlatformAdapter {
  return {
    id: "browser",
    name: "Desktop browser (Tizen mocks)",
    isNative: false,
    registerRemoteKeys() {
      /* Arrow keys, Enter, Escape, and Backspace are listened to in spatial nav. */
    },
    async launchApp(request: AppLaunchRequest): Promise<AppLaunchResult> {
      const app = STREAMING_APPS[request.app];
      const target = request.contentId ? app.deepLink(request.contentId) : app.webUrl;
      return {
        ok: true,
        mode: "mock",
        target,
        message: `Browser mock: would launch ${app.name}${
          request.titleName ? ` — ${request.titleName}` : ""
        }. Deep link kept on-device so testing stays in TV Playa.`,
      };
    },
    async getDiagnostics() {
      return mockDiagnostics();
    },
    async getStorageHealth() {
      return mockStorage();
    },
    async getNetworkHealth() {
      return mockNetwork();
    },
    async getSecuritySnapshot() {
      return {
        unknownApps: 1,
        lastScanHours: 5,
        developerMode: true,
        autoUpdate: true,
      };
    },
    exitApp() {
      /* no-op in browser — Back already handled */
    },
  };
}

export function mockHygiene() {
  return hygieneFindings({
    unknownApps: 1,
    lastScanHours: 5,
    developerMode: true,
    autoUpdate: true,
  });
}
