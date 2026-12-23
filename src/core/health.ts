export interface StorageVolume {
  id: string;
  label: string;
  totalGb: number;
  usedGb: number;
}

export interface StorageReport {
  volumes: StorageVolume[];
  cacheGb: number;
  thumbnailGb: number;
  leftoverInstallsGb: number;
  advice: string[];
}

export interface NetworkReport {
  connected: boolean;
  type: string;
  ip: string;
  gateway: string;
  dns: string;
  internet: boolean;
  advice: string[];
}

export interface SecurityFinding {
  id: string;
  severity: "ok" | "warn" | "info";
  title: string;
  detail: string;
}

export interface TvDiagnostics {
  brand: string;
  model: string;
  firmware: string;
  tizenVersion: string;
  duidRedacted: string;
  resolution: string;
  panel: string;
  uptimeHours: number;
  native: boolean;
}

export function adviseStorage(report: StorageReport): StorageReport {
  const advice: string[] = [];
  const primary = report.volumes[0];
  const usedRatio = primary && primary.totalGb > 0 ? primary.usedGb / primary.totalGb : 0;
  if (usedRatio > 0.8) {
    advice.push("Internal storage is over 80% — clear app caches before installing another streamer.");
  } else if (usedRatio > 0.6) {
    advice.push("Storage is healthy but tightening. Purge leftover installs and thumbnail caches this week.");
  } else {
    advice.push("Storage headroom is comfortable. A monthly cache sweep is enough.");
  }
  if (report.cacheGb >= 2) {
    advice.push(`Streaming apps are holding about ${report.cacheGb.toFixed(1)} GB of cache. Safe to clear from each app's settings.`);
  }
  if (report.leftoverInstallsGb >= 1) {
    advice.push("Unused demo or trial apps are still installed. Uninstalling them reclaims space and reduces attack surface.");
  }
  return { ...report, advice };
}

export function adviseNetwork(report: NetworkReport): NetworkReport {
  const advice: string[] = [];
  if (!report.connected) advice.push("The TV is offline. Check the Ethernet jack or Wi-Fi password.");
  else if (!report.internet) advice.push("LAN is up but WAN is not. Reboot the router, then the TV.");
  else advice.push("Network looks clean. Prefer Ethernet for 4K apps; keep Wi-Fi as failover.");
  if (report.type.toLowerCase().includes("wifi") && report.connected) {
    advice.push("Wi-Fi is active. If 4K stutters, run an Ethernet cable and disable the radio.");
  }
  return { ...report, advice };
}

export function hygieneFindings(input: {
  unknownApps: number;
  lastScanHours: number;
  developerMode: boolean;
  autoUpdate: boolean;
}): SecurityFinding[] {
  const findings: SecurityFinding[] = [
    {
      id: "unknown-apps",
      severity: input.unknownApps > 0 ? "warn" : "ok",
      title: input.unknownApps > 0 ? `${input.unknownApps} sideloaded packages` : "No unknown packages",
      detail:
        input.unknownApps > 0
          ? "Sideloaded widgets can persist after testing. Uninstall anything you do not recognize."
          : "Only store / signed packages are visible in this scan.",
    },
    {
      id: "updates",
      severity: input.autoUpdate ? "ok" : "warn",
      title: input.autoUpdate ? "System auto-update on" : "System auto-update off",
      detail: input.autoUpdate
        ? "Firmware and Smart Hub updates will land overnight."
        : "Turn on auto-update so streamer apps receive security patches.",
    },
    {
      id: "developer",
      severity: input.developerMode ? "info" : "ok",
      title: input.developerMode ? "Developer mode is on" : "Developer mode off",
      detail: input.developerMode
        ? "Expected while sideloading TV Playa. Disable it on household TVs you are not actively flashing."
        : "Retail mode — sideload surface is closed.",
    },
    {
      id: "scan-age",
      severity: input.lastScanHours > 72 ? "warn" : "ok",
      title: input.lastScanHours > 72 ? "Hygiene scan is stale" : "Hygiene scan is fresh",
      detail:
        input.lastScanHours > 72
          ? "Re-run the optimization scan; leftover caches accumulate after a long weekend of kids' apps."
          : "Last scan is recent enough for a living-room TV.",
    },
  ];
  return findings;
}

export function mockStorage(): StorageReport {
  return adviseStorage({
    volumes: [
      { id: "internal", label: "TV internal", totalGb: 8, usedGb: 5.4 },
      { id: "usb", label: "USB (none)", totalGb: 0, usedGb: 0 },
    ],
    cacheGb: 2.3,
    thumbnailGb: 0.4,
    leftoverInstallsGb: 0.8,
    advice: [],
  });
}

export function mockNetwork(): NetworkReport {
  return adviseNetwork({
    connected: true,
    type: "Wi-Fi 5",
    ip: "192.168.1.64",
    gateway: "192.168.1.1",
    dns: "1.1.1.1",
    internet: true,
    advice: [],
  });
}

export function mockDiagnostics(): TvDiagnostics {
  return {
    brand: "Samsung",
    model: "QN90D (browser mock)",
    firmware: "T-NKLAKUC-1401.2",
    tizenVersion: "8.0",
    duidRedacted: "DU1D-••••-92A3",
    resolution: "3840×2160",
    panel: "Mini-LED 4K 144 Hz",
    uptimeHours: 37,
    native: false,
  };
}

export function scoreHygiene(findings: SecurityFinding[]): number {
  const penalties = findings.reduce((sum, finding) => {
    if (finding.severity === "warn") return sum + 18;
    if (finding.severity === "info") return sum + 6;
    return sum;
  }, 0);
  return Math.max(40, 100 - penalties);
}
