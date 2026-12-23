import { useCallback, useEffect, useMemo, useState } from "react";
import { type ResolvedAd } from "./core/ads";
import { ASSISTANT_USAGE_KEY } from "./core/assistant";
import { recommendFor, titleById, type Title } from "./core/catalog";
import {
  hydrateContinue,
  loadContinueWatching,
  markProgress,
  saveContinueWatching,
} from "./core/continueWatching";
import {
  activateDemoPlan,
  loadEntitlement,
  saveEntitlement,
  type PlanId,
} from "./core/entitlement";
import {
  alertPreviewFor,
  appendActivity,
  loadActivity,
  saveActivity,
  type ActivityEvent,
  type AlertPreview,
} from "./core/activity";
import { hygieneFindings } from "./core/health";
import { filterTitles, loadParental, pinMatches, saveParental, type ParentalSettings } from "./core/parental";
import { createBrowserStore, readJson, writeJson } from "./core/storage";
import { getPlatform, type AppLaunchResult } from "./platforms";
import {
  AssistantScreen,
  ContinueScreen,
  DiscoverScreen,
  HealthScreen,
  HomeScreen,
  IdleOverlay,
  LaunchModal,
  NannyScreen,
  ProScreen,
  TitleScreen,
  filteredContinue,
} from "./ui/screens";
import { Focusable, SpatialRoot } from "./ui/SpatialNav";

const NAV: { id: ScreenId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "discover", label: "Discover" },
  { id: "continue", label: "Continue" },
  { id: "health", label: "Health" },
  { id: "nanny", label: "Nanny" },
  { id: "assistant", label: "Assistant" },
  { id: "pro", label: "Pro" },
];

type ScreenId = "home" | "discover" | "continue" | "health" | "nanny" | "assistant" | "pro" | "title";

const IDLE_MS = 30_000;
const store = createBrowserStore();
const platform = getPlatform();

export default function App() {
  const [screen, setScreen] = useState<ScreenId>("home");
  const [history, setHistory] = useState<ScreenId[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<Title | null>(null);
  const [entitlement, setEntitlement] = useState(() => loadEntitlement(store));
  const [parental, setParental] = useState(() => loadParental(store));
  const [continueItems, setContinueItems] = useState(() => loadContinueWatching(store));
  const [activity, setActivity] = useState(() => loadActivity(store));
  const [assistantUsed, setAssistantUsed] = useState(() => Number(readJson(store, ASSISTANT_USAGE_KEY, 0)));
  const [nannyUnlocked, setNannyUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | undefined>();
  const [idle, setIdle] = useState(false);
  const [legend, setLegend] = useState(true);
  const [launch, setLaunch] = useState<AppLaunchResult | null>(null);
  const [lastAlert, setLastAlert] = useState<AlertPreview | null>(null);
  const [diagnostics, setDiagnostics] = useState<Awaited<ReturnType<typeof platform.getDiagnostics>> | null>(null);
  const [storage, setStorage] = useState<Awaited<ReturnType<typeof platform.getStorageHealth>> | null>(null);
  const [network, setNetwork] = useState<Awaited<ReturnType<typeof platform.getNetworkHealth>> | null>(null);
  const [findings, setFindings] = useState(hygieneFindings({ unknownApps: 1, lastScanHours: 5, developerMode: true, autoUpdate: true }));
  const [scanning, setScanning] = useState(false);

  const hydrated = useMemo(() => filteredContinue(hydrateContinue(continueItems), parental), [continueItems, parental]);
  const watchedIds = hydrated.map((item) => item.title.id);
  const recommendations = useMemo(
    () => filterTitles(recommendFor(watchedIds, 8), parental),
    [watchedIds, parental],
  );

  useEffect(() => {
    platform.registerRemoteKeys();
    void Promise.all([
      platform.getDiagnostics(),
      platform.getStorageHealth(),
      platform.getNetworkHealth(),
      platform.getSecuritySnapshot(),
    ]).then(([diag, stor, net, security]) => {
      setDiagnostics(diag);
      setStorage(stor);
      setNetwork(net);
      setFindings(hygieneFindings(security));
    });
  }, []);

  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    const bump = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), IDLE_MS);
    };
    window.addEventListener("keydown", bump);
    window.addEventListener("pointerdown", bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", bump);
      window.removeEventListener("pointerdown", bump);
    };
  }, []);

  useEffect(() => {
    const onHelp = (event: KeyboardEvent) => {
      if (event.key === "?" || (event.shiftKey && event.key === "/")) {
        setLegend((value) => !value);
      }
    };
    window.addEventListener("keydown", onHelp);
    return () => window.removeEventListener("keydown", onHelp);
  }, []);

  const go = useCallback((next: ScreenId) => {
    setHistory((current) => [...current, screen]);
    setScreen(next);
    if (next !== "nanny") setNannyUnlocked(false);
  }, [screen]);

  const back = useCallback(() => {
    if (idle) {
      setIdle(false);
      return;
    }
    if (launch) {
      setLaunch(null);
      return;
    }
    if (nannyUnlocked && screen === "nanny") {
      setNannyUnlocked(false);
      return;
    }
    const prev = history[history.length - 1];
    if (prev) {
      setHistory((current) => current.slice(0, -1));
      setScreen(prev);
      return;
    }
    if (screen !== "home") {
      setScreen("home");
      return;
    }
    platform.exitApp();
  }, [history, idle, launch, nannyUnlocked, screen]);

  const openTitle = (title: Title) => {
    setSelectedTitle(title);
    go("title");
  };

  const resume = async (title: Title) => {
    const result = await platform.launchApp({
      app: title.app,
      contentId: title.contentId,
      titleName: title.name,
    });
    setLaunch(result);
    const nextContinue = markProgress(continueItems, title.id, 0.05 + Math.random() * 0.2);
    setContinueItems(nextContinue);
    saveContinueWatching(store, nextContinue);
    const event: Omit<ActivityEvent, "id"> = {
      at: new Date().toISOString(),
      kind: "launch",
      title: title.name,
      detail: `Launch requested · ${title.app}`,
      wouldAlert: false,
    };
    const nextActivity = appendActivity(activity, event);
    setActivity(nextActivity);
    saveActivity(store, nextActivity);
  };

  const openAd = (ad: ResolvedAd) => {
    setLaunch({
      ok: true,
      mode: "mock",
      target: ad.link.url,
      message: `${ad.label} · ${ad.creative.title}. ${ad.link.disclosure}. TV Playa does not overlay other apps to show this.`,
    });
  };

  const updateParental = (next: ParentalSettings) => {
    setParental(next);
    saveParental(store, next);
  };

  const setPlan = (plan: PlanId) => {
    const next = activateDemoPlan(plan);
    setEntitlement(next);
    saveEntitlement(store, next);
  };

  const scan = async () => {
    setScanning(true);
    const [stor, net, security] = await Promise.all([
      platform.getStorageHealth(),
      platform.getNetworkHealth(),
      platform.getSecuritySnapshot(),
    ]);
    setStorage(stor);
    setNetwork(net);
    setFindings(hygieneFindings({ ...security, lastScanHours: 0 }));
    setScanning(false);
    const nextActivity = appendActivity(activity, {
      at: new Date().toISOString(),
      kind: "scan",
      title: "Optimization scan",
      detail: "Storage, network, and package hygiene refreshed",
      wouldAlert: false,
    });
    setActivity(nextActivity);
    saveActivity(store, nextActivity);
  };

  const stage = (() => {
    if (screen === "discover") {
      return <DiscoverScreen settings={parental} watchedIds={watchedIds} onOpenTitle={openTitle} />;
    }
    if (screen === "continue") {
      return <ContinueScreen items={hydrated} onResume={resume} onOpenTitle={openTitle} />;
    }
    if (screen === "health") {
      if (!diagnostics || !storage || !network) {
        return (
          <section className="panel">
            <h1>Reading Tizen telemetry…</h1>
          </section>
        );
      }
      return (
        <HealthScreen
          diagnostics={diagnostics}
          storage={storage}
          network={network}
          findings={findings}
          entitlement={entitlement}
          scanning={scanning}
          onScan={scan}
          onOpenAd={openAd}
        />
      );
    }
    if (screen === "nanny") {
      return (
        <NannyScreen
          unlocked={nannyUnlocked}
          error={pinError}
          settings={parental}
          activity={activity}
          entitlement={entitlement}
          lastAlert={lastAlert}
          onUnlock={(pin) => {
            if (pinMatches(parental, pin)) {
              setNannyUnlocked(true);
              setPinError(undefined);
            } else {
              setPinError("That PIN does not match. Demo PIN is 0000.");
            }
          }}
          onChange={updateParental}
          onPreview={(event) => setLastAlert(alertPreviewFor(event, entitlement.plan !== "free"))}
        />
      );
    }
    if (screen === "assistant") {
      return (
        <AssistantScreen
          continueWatching={hydrated}
          entitlement={entitlement}
          used={assistantUsed}
          onUse={() => {
            const next = assistantUsed + 1;
            setAssistantUsed(next);
            writeJson(store, ASSISTANT_USAGE_KEY, next);
          }}
        />
      );
    }
    if (screen === "pro") {
      return <ProScreen entitlement={entitlement} onSetPlan={setPlan} />;
    }
    if (screen === "title" && selectedTitle) {
      return (
        <TitleScreen
          title={selectedTitle}
          settings={parental}
          now={new Date()}
          onResume={resume}
          onBack={back}
        />
      );
    }
    return (
      <HomeScreen
        continueWatching={hydrated}
        entitlement={entitlement}
        recommendations={recommendations}
        onResume={resume}
        onOpenTitle={openTitle}
        onOpenAd={openAd}
      />
    );
  })();

  return (
    <SpatialRoot resetKey={`${screen}-${idle}-${Boolean(launch)}-${nannyUnlocked}`} onBack={back} onExit={() => platform.exitApp()}>
      <div className="app-shell">
        <nav className="rail" aria-label="Main">
          <p className="wordmark">
            TV <span>Playa</span>
          </p>
          <p className="eyebrow">{platform.name}</p>
          {NAV.map((item) => (
            <Focusable
              key={item.id}
              navId={`nav-${item.id}`}
              scope="rail"
              className="rail-btn"
              aria-current={screen === item.id ? "page" : undefined}
              onClick={() => {
                setScreen(item.id);
                setHistory([]);
                if (item.id !== "nanny") setNannyUnlocked(false);
              }}
            >
              {item.label}
            </Focusable>
          ))}
        </nav>
        <main className="stage">{stage}</main>
      </div>
      {legend ? (
        <div className="legend">
          Arrows move · Enter selects · Esc/Backspace/Return backs · ? hides this legend · PIN 0000
        </div>
      ) : null}
      {idle ? <IdleOverlay entitlement={entitlement} onDismiss={() => setIdle(false)} onOpenAd={openAd} /> : null}
      {launch ? (
        <LaunchModal message={launch.message} target={launch.target} onClose={() => setLaunch(null)} />
      ) : null}
    </SpatialRoot>
  );
}

export function resolveTitle(id: string): Title | undefined {
  return titleById(id);
}
