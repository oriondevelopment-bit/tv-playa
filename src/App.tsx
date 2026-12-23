import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type ResolvedAd } from "./core/ads";
import { ASSISTANT_USAGE_KEY } from "./core/assistant";
import { titleById, type GenreId, type Title } from "./core/catalog";
import {
  loadConsent,
  loadVoiceMode,
  saveConsent,
  saveVoiceMode,
  toggleConsent,
  type ConsentToggleKey,
} from "./core/consent";
import {
  loadMinimalHud,
  loadPairing,
  micSourceBadge,
  saveMinimalHud,
  savePairing,
} from "./core/pairing";
import {
  createSpeechSynthesisAdapter,
  loadGrokVoice,
  saveGrokVoice,
  type GrokVoice,
} from "./core/grokVoice";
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
import { loadParental, pinMatches, saveParental, type ParentalSettings } from "./core/parental";
import { createBrowserStore, readJson, writeJson } from "./core/storage";
import { getPlatform, type AppLaunchResult } from "./platforms";
import {
  AssistantScreen,
  ContinueScreen,
  DiscoverScreen,
  HealthScreen,
  IdleOverlay,
  LaunchModal,
  NannyScreen,
  ProScreen,
  TitleScreen,
  filteredContinue,
} from "./ui/screens";
import {
  CinemaStage,
  HudBottomLeft,
  HudBottomRight,
  HudTopLeft,
  HudTopRight,
  type HudMenu,
  type OverlayId,
  type TrSubmenu,
} from "./ui/Hud";
import {
  DEMO_HOUSEHOLD_ID,
  buildDisplayEvent,
  buildPlacementDecideRequest,
  createTvPlayaBackendStub,
  toHouseholdConsent,
  type PlacementDecision,
} from "./services/summitContract";
import { GrokVoiceOrb, type VoiceOrbState } from "./ui/GrokVoiceOrb";
import { AMBIENT_IDLE_MS, HUD_FADE_MS } from "./ui/hud";
import { Focusable, SpatialRoot } from "./ui/SpatialNav";

const store = createBrowserStore();
const platform = getPlatform();

export default function App() {
  const [screen, setScreen] = useState<OverlayId>("home");
  const [selectedTitle, setSelectedTitle] = useState<Title | null>(null);
  const [genre, setGenre] = useState<GenreId | "all">("all");
  const [entitlement, setEntitlement] = useState(() => loadEntitlement(store));
  const [parental, setParental] = useState(() => loadParental(store));
  const [continueItems, setContinueItems] = useState(() => loadContinueWatching(store));
  const [activity, setActivity] = useState(() => loadActivity(store));
  const [assistantUsed, setAssistantUsed] = useState(() => Number(readJson(store, ASSISTANT_USAGE_KEY, 0)));
  const [nannyUnlocked, setNannyUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | undefined>();
  const [ambient, setAmbient] = useState(false);
  const [hudSleeping, setHudSleeping] = useState(false);
  const [hudLocked, setHudLocked] = useState(false);
  const [legend, setLegend] = useState(true);
  const [launch, setLaunch] = useState<AppLaunchResult | null>(null);
  const [lastAlert, setLastAlert] = useState<AlertPreview | null>(null);
  const [diagnostics, setDiagnostics] = useState<Awaited<ReturnType<typeof platform.getDiagnostics>> | null>(null);
  const [storage, setStorage] = useState<Awaited<ReturnType<typeof platform.getStorageHealth>> | null>(null);
  const [network, setNetwork] = useState<Awaited<ReturnType<typeof platform.getNetworkHealth>> | null>(null);
  const [findings, setFindings] = useState(hygieneFindings({ unknownApps: 1, lastScanHours: 5, developerMode: true, autoUpdate: true }));
  const [scanning, setScanning] = useState(false);
  const [consent, setConsent] = useState(() => loadConsent(store));
  const [voice, setVoice] = useState(() => loadGrokVoice(store));
  const [voiceMode, setVoiceMode] = useState(() => loadVoiceMode(store));
  const [menu, setMenu] = useState<HudMenu>(null);
  const [trSubmenu, setTrSubmenu] = useState<TrSubmenu>(null);
  const [placement, setPlacement] = useState<PlacementDecision | null>(null);
  const [minimalHud, setMinimalHud] = useState(() => loadMinimalHud(store));
  const [pairing, setPairing] = useState(() => loadPairing(store));
  const [orbState, setOrbState] = useState<VoiceOrbState>("idle");
  const [orbCaption, setOrbCaption] = useState<string | undefined>();

  const backend = useMemo(() => createTvPlayaBackendStub(), []);
  const voiceAdapter = useMemo(() => createSpeechSynthesisAdapter(), []);
  const canFadeHud = screen === "home" && !launch && !ambient && !hudLocked && !menu;
  const sleepingRef = useRef(false);
  sleepingRef.current = hudSleeping && canFadeHud;

  const hydrated = useMemo(() => filteredContinue(hydrateContinue(continueItems), parental), [continueItems, parental]);
  const watchedIds = hydrated.map((item) => item.title.id);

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
    if (!canFadeHud) {
      setHudSleeping(false);
      return;
    }
    const initialDelay = minimalHud ? 0 : HUD_FADE_MS;
    let fadeTimer = window.setTimeout(() => setHudSleeping(true), initialDelay);
    const wake = (event: Event) => {
      const wasSleeping = sleepingRef.current;
      setHudSleeping(false);
      window.clearTimeout(fadeTimer);
      fadeTimer = window.setTimeout(() => setHudSleeping(true), HUD_FADE_MS);
      if (wasSleeping && event instanceof KeyboardEvent && event.key.startsWith("Arrow")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("keydown", wake, true);
    window.addEventListener("pointerdown", wake, true);
    window.addEventListener("pointermove", wake, true);
    window.addEventListener("mousemove", wake, true);
    return () => {
      window.clearTimeout(fadeTimer);
      window.removeEventListener("keydown", wake, true);
      window.removeEventListener("pointerdown", wake, true);
      window.removeEventListener("pointermove", wake, true);
      window.removeEventListener("mousemove", wake, true);
    };
  }, [canFadeHud, minimalHud]);

  useEffect(() => {
    const request = buildPlacementDecideRequest({
      slotId: "home-hero",
      householdId: DEMO_HOUSEHOLD_ID,
      deviceClass: platform.id,
      consent,
      parental,
    });
    void backend.decidePlacement(request).then(setPlacement);
    void backend.putConsent(DEMO_HOUSEHOLD_ID, toHouseholdConsent(consent, parental));
  }, [consent, parental, backend]);

  useEffect(() => {
    if (screen !== "home" || launch || hudLocked || menu) {
      setAmbient(false);
      return;
    }
    let timer = window.setTimeout(() => setAmbient(true), AMBIENT_IDLE_MS);
    const bump = () => {
      setAmbient(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAmbient(true), AMBIENT_IDLE_MS);
    };
    window.addEventListener("keydown", bump);
    window.addEventListener("pointerdown", bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", bump);
      window.removeEventListener("pointerdown", bump);
    };
  }, [screen, launch, hudLocked, menu]);

  useEffect(() => {
    const onHelp = (event: KeyboardEvent) => {
      if (event.key === "?" || (event.shiftKey && event.key === "/")) {
        setLegend((value) => !value);
      }
    };
    window.addEventListener("keydown", onHelp);
    return () => window.removeEventListener("keydown", onHelp);
  }, []);

  const go = useCallback((next: OverlayId) => {
    setScreen(next);
    setHudSleeping(false);
    setMenu(null);
    setTrSubmenu(null);
    if (next !== "nanny") setNannyUnlocked(false);
  }, []);

  const back = useCallback(() => {
    if (trSubmenu) {
      setTrSubmenu(null);
      return;
    }
    if (menu) {
      setMenu(null);
      return;
    }
    if (launch) {
      setLaunch(null);
      return;
    }
    if (ambient) {
      setAmbient(false);
      return;
    }
    if (nannyUnlocked && screen === "nanny") {
      setNannyUnlocked(false);
      return;
    }
    if (screen !== "home") {
      setScreen("home");
      return;
    }
    platform.exitApp();
  }, [ambient, launch, menu, nannyUnlocked, screen, trSubmenu]);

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
    void backend.reportDisplayEvent(buildDisplayEvent({ kind: "companion_handoff", slotId: ad.creative.slot }));
    setLaunch({
      ok: true,
      mode: "mock",
      target: ad.link.url,
      message: `${ad.label} · ${ad.creative.title}. ${ad.link.disclosure}. TV Playa does not overlay other apps to show this.`,
    });
  };

  const selectVoice = (next: GrokVoice) => {
    setVoice(next);
    saveGrokVoice(store, next);
  };

  const previewVoice = (next: GrokVoice) => {
    selectVoice(next);
    setOrbState("speaking");
    setOrbCaption(`${next.name}. Super intelligence, not just AI.`);
    void voiceAdapter.preview(next).finally(() => {
      window.setTimeout(() => {
        setOrbState("idle");
        setOrbCaption(undefined);
      }, 1600);
    });
    void backend.reportDisplayEvent(buildDisplayEvent({ kind: "voice_engagement" }));
  };

  const updateConsent = (key: ConsentToggleKey) => {
    const next = toggleConsent(consent, key);
    setConsent(next);
    saveConsent(store, next);
  };

  const pairDevice = (source: "phone" | "watch") => {
    const next = { ...pairing, paired: true, source };
    setPairing(next);
    savePairing(store, next);
    void backend.reportDisplayEvent(buildDisplayEvent({ kind: "qr_displayed" }));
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

  const overlay = (() => {
    if (screen === "discover") {
      return <DiscoverScreen settings={parental} watchedIds={watchedIds} onOpenTitle={openTitle} />;
    }
    if (screen === "continue") {
      return <ContinueScreen items={hydrated} onResume={resume} onOpenTitle={openTitle} />;
    }
    if (screen === "health") {
      if (!diagnostics || !storage || !network) {
        return (
          <section>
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
          voice={voice}
          voiceMode={voiceMode}
          onSelectVoice={selectVoice}
          onPreviewVoice={previewVoice}
          pairing={pairing}
          onPair={pairDevice}
          onVoiceState={(next, caption) => {
            setOrbState(next);
            setOrbCaption(caption);
          }}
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
    return null;
  })();

  const hudAsleep = canFadeHud && hudSleeping;

  return (
    <SpatialRoot
      resetKey={`${screen}-${ambient}-${Boolean(launch)}-${nannyUnlocked}-${hudAsleep}-${menu}-${trSubmenu}`}
      onBack={back}
      onExit={() => platform.exitApp()}
    >
      <div className="cinema" data-hud={hudAsleep ? "sleeping" : "awake"}>
        <CinemaStage hero={hydrated[0]} />
        <div
          className={`hud-layer ${hudAsleep ? "is-sleeping" : ""}`}
          data-testid="hud-cluster"
          data-hud-sleep={hudAsleep ? "true" : undefined}
        >
          <HudTopLeft
            platformName={platform.name}
            screen={screen === "title" ? "home" : screen}
            menuOpen={menu === "tl"}
            onToggleMenu={() => {
              setTrSubmenu(null);
              setMenu((current) => (current === "tl" ? null : "tl"));
            }}
            onNav={go}
          />
          <HudTopRight
            entitlement={entitlement}
            parental={parental}
            findings={findings}
            locked={hudLocked}
            voice={voice}
            voiceMode={voiceMode}
            consent={consent}
            menuOpen={menu === "tr"}
            submenu={trSubmenu}
            onToggleMenu={() => {
              setTrSubmenu(null);
              setMenu((current) => (current === "tr" ? null : "tr"));
            }}
            onToggleLock={() => setHudLocked((value) => !value)}
            onToggleVoiceMode={() => {
              const next = !voiceMode;
              setVoiceMode(next);
              saveVoiceMode(store, next);
            }}
            onToggleConsent={updateConsent}
            onSetPlan={(plan) => setPlan(plan)}
            onOpenNanny={() => go("nanny")}
            onOpenVoiceSub={() => setTrSubmenu("voice")}
            onOpenPair={() => {
              setTrSubmenu("pair");
              void backend.reportDisplayEvent(buildDisplayEvent({ kind: "qr_displayed" }));
            }}
            onSelectVoice={selectVoice}
            onPreviewVoice={previewVoice}
            onBackSub={() => setTrSubmenu(null)}
            minimalHud={minimalHud}
            onToggleMinimal={() => {
              const next = !minimalHud;
              setMinimalHud(next);
              saveMinimalHud(store, next);
              if (next) setHudSleeping(true);
            }}
            pairing={pairing}
            onPair={pairDevice}
          />
          <HudBottomLeft
            items={hydrated}
            genre={genre}
            onGenre={setGenre}
            onResume={resume}
            onOpenTitle={openTitle}
            onOpenContinue={() => go("continue")}
          />
          <HudBottomRight entitlement={entitlement} voice={voice} placement={placement} onOpenAd={openAd} />
          {legend && !hudAsleep ? (
            <div className="legend">
              Arrows move · Enter selects · Esc collapses menus · HUD fades in 6s · PIN 0000
            </div>
          ) : null}
        </div>
        <GrokVoiceOrb
          voice={voice}
          state={orbState}
          micBadge={micSourceBadge(pairing)}
          caption={orbCaption}
          compact={hudAsleep}
          onActivate={() => go("assistant")}
        />
        {overlay ? (
          <div className="hud-drawer-root">
            <div className="hud-drawer" data-nav-trap="true">
              <Focusable navId="drawer-close" className="hud-mini drawer-close" onClick={back}>
                Close
              </Focusable>
              {overlay}
            </div>
          </div>
        ) : null}
      </div>
      {ambient ? <IdleOverlay entitlement={entitlement} onDismiss={() => setAmbient(false)} onOpenAd={openAd} /> : null}
      {launch ? (
        <LaunchModal message={launch.message} target={launch.target} onClose={() => setLaunch(null)} />
      ) : null}
    </SpatialRoot>
  );
}

export function resolveTitle(id: string): Title | undefined {
  return titleById(id);
}
