import { describe, expect, it } from "vitest";
import { adviseStorage, hygieneFindings, scoreHygiene } from "./health";

describe("health advisor", () => {
  it("warns when storage is tight", () => {
    const report = adviseStorage({
      volumes: [{ id: "internal", label: "TV", totalGb: 8, usedGb: 7.2 }],
      cacheGb: 2.5,
      thumbnailGb: 0.4,
      leftoverInstallsGb: 1.2,
      advice: [],
    });
    expect(report.advice.join(" ")).toMatch(/80%/);
    expect(report.advice.join(" ")).toMatch(/cache/i);
  });

  it("scores hygiene from findings", () => {
    const findings = hygieneFindings({
      unknownApps: 2,
      lastScanHours: 96,
      developerMode: true,
      autoUpdate: false,
    });
    expect(findings.some((item) => item.severity === "warn")).toBe(true);
    expect(scoreHygiene(findings)).toBeLessThan(90);
  });
});
