import { afterEach, describe, expect, it } from "vitest";
import { createBrowserAdapter } from "./browser";
import { createTizenAdapter } from "./tizen";
import { STREAMING_APPS } from "./apps";

afterEach(() => {
  delete window.tizen;
  delete window.webapis;
});

describe("Tizen adapter shims", () => {
  it("falls back to the browser mock when tizen/webapis are missing", async () => {
    const browser = createBrowserAdapter();
    const tizen = createTizenAdapter(browser);
    tizen.registerRemoteKeys();
    const launch = await tizen.launchApp({ app: "netflix", contentId: "80057281", titleName: "Stranger Things" });
    expect(launch.mode).toBe("mock");
    expect(launch.target).toContain("netflix.com");
    const diag = await tizen.getDiagnostics();
    expect(diag.brand).toBe("Samsung");
    expect(diag.native).toBe(false);
  });

  it("uses native launch when tizen.application.launch succeeds", async () => {
    const launched: string[] = [];
    window.tizen = {
      application: {
        launch: (id: string, success?: () => void) => {
          launched.push(id);
          success?.();
        },
        getCurrentApplication: () => ({ exit: () => undefined, appInfo: { id: "NOICTVPLYA.TVPlaya" } }),
      },
      tvinputdevice: {
        registerKey: () => undefined,
        registerKeyBatch: () => undefined,
      },
    };
    const adapter = createTizenAdapter(createBrowserAdapter());
    adapter.registerRemoteKeys();
    const result = await adapter.launchApp({ app: "prime" });
    expect(result.mode).toBe("native");
    expect(result.ok).toBe(true);
    expect(launched[0]).toBe(STREAMING_APPS.prime.tizenAppIds[0]);
    delete window.tizen;
  });
});
