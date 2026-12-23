import { createBrowserAdapter } from "./browser";
import { createTizenAdapter, isTizenRuntime } from "./tizen";
import type { PlatformAdapter } from "./types";

let cached: PlatformAdapter | null = null;

export function getPlatform(): PlatformAdapter {
  if (cached) return cached;
  const browser = createBrowserAdapter();
  cached =
    typeof window !== "undefined" && window.tizen
      ? createTizenAdapter(browser)
      : browser;
  return cached;
}

export function resetPlatformCache(): void {
  cached = null;
}

export { createBrowserAdapter, createTizenAdapter, isTizenRuntime };
export type { AppLaunchRequest, AppLaunchResult, PlatformAdapter } from "./types";
export { TIZEN_EXIT, TIZEN_RETURN } from "./types";
