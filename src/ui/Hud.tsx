import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { fillNativeSlot, type ResolvedAd } from "../core/ads";
import { GENRES, initialsFor, type GenreId, type Title } from "../core/catalog";
import { TAGLINE_PRIMARY, TAGLINE_SPLASH } from "../core/brand";
import type { ConsentState, ConsentToggleKey } from "../core/consent";
import { isPro, type EntitlementState } from "../core/entitlement";
import type { GrokVoice } from "../core/grokVoice";
import { GROK_VOICES } from "../core/grokVoice";
import { isWithinQuietHours, type ParentalSettings } from "../core/parental";
import type { HydratedContinue } from "../core/continueWatching";
import { scoreHygiene, type SecurityFinding } from "../core/health";
import type { PlacementResponse } from "../services/summitContract";
import { micSourceBadge, type PairingState } from "../core/pairing";
import { appName, launchLabel } from "../platforms/apps";
import { AdSlot } from "./AdSlot";
import { PoweredByGrok } from "./GrokVoiceSelector";
import { PairingCard } from "./PairingCard";
import { Focusable, PosterArt } from "./SpatialNav";

export type OverlayId = "home" | "discover" | "continue" | "health" | "nanny" | "assistant" | "pro" | "title";
export type HudMenu = null | "tl" | "tr";
export type TrSubmenu = null | "voice" | "pair";

const NAV_PILLS: { id: OverlayId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "discover", label: "Discover" },
  { id: "health", label: "Health" },
  { id: "nanny", label: "Nanny" },
  { id: "pro", label: "Pro" },
];

const TL_MENU: { id: OverlayId; label: string; hint: string }[] = [
  { id: "home", label: "Home Stage", hint: "Open cinema" },
  { id: "discover", label: "Discover Genres", hint: "Rails" },
  { id: "continue", label: "Continue Watching", hint: "Resume" },
  { id: "health", label: "TV Health", hint: "Hygiene" },
  { id: "nanny", label: "Nanny Mode", hint: "PIN 0000" },
  { id: "pro", label: "Pro / Family Pass", hint: "IAP demo" },
];

export function CinemaStage({ hero }: { hero?: HydratedContinue }) {
  const accent = hero?.title.accent ?? "#c9a227";
  const initials = hero ? initialsFor(hero.title.name) : "TV";
  return (
    <div
      className="cinema-stage"
      data-testid="cinema-stage"
      style={{ "--stage-accent": accent } as CSSProperties}
    >
      <div className="cinema-wash" />
      <div className="cinema-grain" />
      <div className="cinema-vignette" />
      <p className="cinema-watermark" aria-hidden>
        {initials}
      </p>
      {hero ? (
        <div className="cinema-lower">
          <p className="kicker">{appName(hero.title.app)}</p>
          <h1>{hero.title.name}</h1>
          <p className="cinema-meta">
            {hero.episodeLabel} · {hero.minutesLeft} min left
          </p>
          <p className="cinema-tagline">{TAGLINE_SPLASH}</p>
        </div>
      ) : (
        <div className="cinema-lower">
          <p className="kicker">{TAGLINE_PRIMARY}</p>
          <h1>TV Playa</h1>
          <p className="cinema-meta">{TAGLINE_SPLASH}</p>
        </div>
      )}
    </div>
  );
}

export function HudTopLeft({
  platformName,
  screen,
  menuOpen,
  onToggleMenu,
  onNav,
}: {
  platformName: string;
  screen: OverlayId;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onNav: (id: OverlayId) => void;
}) {
  return (
    <section className={`hud-cluster hud-tl ${menuOpen ? "has-menu" : ""}`} aria-label="Navigation">
      <p className="wordmark">
        TV <span>Playa</span>
      </p>
      <p className="eyebrow">{platformName}</p>
      <div className="hud-pills">
        <Focusable
          navId="nav-tl-menu"
          scope="hud-tl"
          className={`hud-pill ${menuOpen ? "is-on" : ""}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={onToggleMenu}
        >
          Menu
        </Focusable>
        {NAV_PILLS.map((item) => (
          <Focusable
            key={item.id}
            navId={`nav-${item.id}`}
            scope="hud-tl"
            className="hud-pill"
            aria-current={screen === item.id ? "page" : undefined}
            onClick={() => onNav(item.id)}
          >
            {item.label}
          </Focusable>
        ))}
      </div>
      {menuOpen ? (
        <HudDropdown corner="tl" title="Stage menu" testId="hud-menu-tl">
          {TL_MENU.map((item, index) => (
            <Focusable
              key={item.id}
              navId={`tl-menu-${item.id}`}
              scope="menu-tl"
              preferred={index === 0}
              className={`hud-drop-item ${screen === item.id ? "is-on" : ""}`}
              onClick={() => onNav(item.id)}
            >
              <span>{item.label}</span>
              <em>{item.hint}</em>
            </Focusable>
          ))}
        </HudDropdown>
      ) : null}
    </section>
  );
}

export function HudTopRight({
  entitlement,
  parental,
  findings,
  locked,
  voice,
  voiceMode,
  consent,
  menuOpen,
  submenu,
  onToggleMenu,
  onToggleLock,
  onToggleVoiceMode,
  onToggleConsent,
  onSetPlan,
  onOpenNanny,
  onOpenVoiceSub,
  onOpenPair,
  onSelectVoice,
  onPreviewVoice,
  onBackSub,
  minimalHud,
  onToggleMinimal,
  pairing,
  onPair,
}: {
  entitlement: EntitlementState;
  parental: ParentalSettings;
  findings: SecurityFinding[];
  locked: boolean;
  voice: GrokVoice;
  voiceMode: boolean;
  consent: ConsentState;
  menuOpen: boolean;
  submenu: TrSubmenu;
  onToggleMenu: () => void;
  onToggleLock: () => void;
  onToggleVoiceMode: () => void;
  onToggleConsent: (key: ConsentToggleKey) => void;
  onSetPlan: (plan: "free" | "family") => void;
  onOpenNanny: () => void;
  onOpenVoiceSub: () => void;
  onOpenPair: () => void;
  onSelectVoice: (voice: GrokVoice) => void;
  onPreviewVoice: (voice: GrokVoice) => void;
  onBackSub: () => void;
  minimalHud: boolean;
  onToggleMinimal: () => void;
  pairing: PairingState;
  onPair: (source: "phone" | "watch") => void;
}) {
  const pro = isPro(entitlement);
  const quiet = isWithinQuietHours(parental.quietHours);
  const score = scoreHygiene(findings);
  const nannyHint = quiet ? "Quiet hours on" : `Ceiling ${parental.ratingCeiling}`;
  return (
    <section className={`hud-cluster hud-tr ${menuOpen ? "has-menu" : ""}`} aria-label="Status">
      <HudClock />
      <PoweredByGrok compact testId="powered-by-grok" />
      <div className="hud-status-row">
        <span className={`hud-badge ${pro ? "is-pro" : ""}`}>{pro ? "Pro" : "Free"}</span>
        <span className={`hud-badge ${quiet ? "is-warn" : ""}`}>
          Nanny {quiet ? "quiet hours" : parental.ratingCeiling}
        </span>
        <span className="hud-badge">Health {score}</span>
        <span className="hud-badge">{micSourceBadge(pairing)}</span>
      </div>
      <div className="hud-tr-actions">
        <Focusable
          navId="nav-tr-menu"
          scope="hud-tr"
          className={`hud-mini ${menuOpen ? "is-on" : ""}`}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={onToggleMenu}
        >
          System
        </Focusable>
        <Focusable
          navId="hud-lock"
          scope="hud-tr"
          className={`hud-lock ${locked ? "is-on" : ""}`}
          aria-pressed={locked}
          onClick={onToggleLock}
        >
          {locked ? "HUD locked" : "Lock HUD"}
        </Focusable>
      </div>
      {menuOpen ? (
        <HudDropdown
          corner="tr"
          title={submenu === "voice" ? "Grok Voice" : submenu === "pair" ? "Pair mic" : "System / Status"}
          testId="hud-menu-tr"
        >
          {submenu === "pair" ? (
            <>
              <Focusable navId="tr-menu-pair-back" scope="menu-tr" preferred className="hud-drop-item" onClick={onBackSub}>
                <span>◂ Back</span>
                <em>System</em>
              </Focusable>
              <PairingCard pairing={pairing} prefix="tr" onPair={onPair} />
            </>
          ) : submenu === "voice" ? (
            <>
              <Focusable navId="tr-menu-voice-back" scope="menu-tr" preferred className="hud-drop-item" onClick={onBackSub}>
                <span>◂ Back</span>
                <em>System</em>
              </Focusable>
              {GROK_VOICES.map((item) => (
                <Focusable
                  key={item.id}
                  navId={`tr-menu-voice-${item.id}`}
                  scope="menu-tr"
                  className={`hud-drop-item ${item.id === voice.id ? "is-on" : ""}`}
                  onClick={() => onSelectVoice(item)}
                >
                  <span>
                    {item.name} · {item.tag}
                  </span>
                  <em>{item.id === voice.id ? "Active" : "Select"}</em>
                </Focusable>
              ))}
              <Focusable
                navId="tr-menu-voice-preview"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onPreviewVoice(voice)}
              >
                <span>Preview {voice.name}</span>
                <em>Speak</em>
              </Focusable>
            </>
          ) : (
            <>
              <Focusable
                navId="tr-menu-lock"
                scope="menu-tr"
                preferred
                className="hud-drop-item"
                onClick={onToggleLock}
              >
                <span>HUD Lock</span>
                <em>{locked ? "On" : "Off"}</em>
              </Focusable>
              <Focusable navId="tr-menu-minimal" scope="menu-tr" className="hud-drop-item" onClick={onToggleMinimal}>
                <span>Minimal HUD</span>
                <em>{minimalHud ? "On" : "Off"}</em>
              </Focusable>
              <Focusable navId="tr-menu-voice-mode" scope="menu-tr" className="hud-drop-item" onClick={onToggleVoiceMode}>
                <span>Voice Mode</span>
                <em>{voiceMode ? "On" : "Off"}</em>
              </Focusable>
              <Focusable navId="tr-menu-nanny" scope="menu-tr" className="hud-drop-item" onClick={onOpenNanny}>
                <span>Nanny Quick Status</span>
                <em>{nannyHint}</em>
              </Focusable>
              <Focusable
                navId="tr-menu-ads"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onToggleConsent("personalizedAds")}
              >
                <span>Personalized ads</span>
                <em>{consent.personalizedAds ? "Opted in" : "Off"}</em>
              </Focusable>
              <Focusable navId="tr-menu-pair" scope="menu-tr" className="hud-drop-item" onClick={onOpenPair}>
                <span>Pair Phone / Watch Mic ▸</span>
                <em>{micSourceBadge(pairing)}</em>
              </Focusable>
              <Focusable
                navId="tr-menu-profiling"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onToggleConsent("tasteProfiling")}
              >
                <span>Taste profiling</span>
                <em>{consent.tasteProfiling ? "Opted in" : "Off"}</em>
              </Focusable>
              <Focusable
                navId="tr-menu-demo"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onToggleConsent("demographics")}
              >
                <span>Demographics</span>
                <em>{consent.demographics ? "Opted in" : "Off"}</em>
              </Focusable>
              <Focusable
                navId="tr-menu-location"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onToggleConsent("coarseLocation")}
              >
                <span>Coarse location</span>
                <em>{consent.coarseLocation ? "Opted in" : "Off"}</em>
              </Focusable>
              <Focusable
                navId="tr-menu-tier"
                scope="menu-tr"
                className="hud-drop-item"
                onClick={() => onSetPlan(pro ? "free" : "family")}
              >
                <span>{pro ? "Switch to Free" : "Switch to Pro"}</span>
                <em>{pro ? "Ads on" : "Family Pass"}</em>
              </Focusable>
              <Focusable navId="tr-menu-voice" scope="menu-tr" className="hud-drop-item" onClick={onOpenVoiceSub}>
                <span>Grok Voice ▸</span>
                <em>
                  {voice.name} · {voice.tag}
                </em>
              </Focusable>
            </>
          )}
        </HudDropdown>
      ) : null}
    </section>
  );
}

export function HudBottomLeft({
  items,
  genre,
  onGenre,
  onResume,
  onOpenTitle,
  onOpenContinue,
}: {
  items: HydratedContinue[];
  genre: GenreId | "all";
  onGenre: (id: GenreId | "all") => void;
  onResume: (title: Title) => void;
  onOpenTitle: (title: Title) => void;
  onOpenContinue: () => void;
}) {
  const hero = items[0];
  const visible = genre === "all" ? items : items.filter((item) => item.title.genre === genre);
  return (
    <section className="hud-cluster hud-bl" aria-label="Continue watching">
      <div className="hud-bl-head">
        <p className="kicker">Continue watching</p>
        <Focusable navId="nav-continue" scope="hud-bl" className="hud-mini" onClick={onOpenContinue}>
          See all
        </Focusable>
      </div>
      {hero ? (
        <Focusable navId="home-resume" scope="hud-bl" preferred className="btn primary hud-resume" onClick={() => onResume(hero.title)}>
          {launchLabel(hero.title)}
        </Focusable>
      ) : null}
      <div className="hud-mini-rail">
        {visible.slice(0, 6).map((item) => (
          <Focusable
            key={item.titleId}
            navId={`cw-mini-${item.titleId}`}
            scope="hud-bl"
            className="mini-poster"
            onClick={() => onOpenTitle(item.title)}
          >
            <PosterArt accent={item.title.accent} initials={initialsFor(item.title.name)} name={item.title.name} />
          </Focusable>
        ))}
      </div>
      <div className="hud-genre-row">
        <Focusable
          navId="genre-all"
          scope="hud-bl"
          className={`hud-mini ${genre === "all" ? "is-on" : ""}`}
          onClick={() => onGenre("all")}
        >
          All
        </Focusable>
        {GENRES.slice(0, 6).map((item) => (
          <Focusable
            key={item.id}
            navId={`genre-${item.id}`}
            scope="hud-bl"
            className={`hud-mini ${genre === item.id ? "is-on" : ""}`}
            onClick={() => onGenre(item.id)}
          >
            {item.label}
          </Focusable>
        ))}
      </div>
    </section>
  );
}

export function HudBottomRight({
  entitlement,
  voice,
  placement,
  onOpenAd,
}: {
  entitlement: EntitlementState;
  voice: GrokVoice;
  placement: PlacementResponse | null;
  onOpenAd: (ad: ResolvedAd) => void;
}) {
  const ad = fillNativeSlot("home-hero", entitlement, placement);
  return (
    <section className="hud-cluster hud-br" aria-label="Companion">
      {ad ? <AdSlot ad={ad} navId="home-ad" compact onActivate={onOpenAd} /> : null}
      <p className="hud-ask-hint">
        {voice.name} · {voice.tag} · Powered by Grok
      </p>
    </section>
  );
}

function HudDropdown({
  corner,
  title,
  testId,
  children,
}: {
  corner: "tl" | "tr";
  title: string;
  testId: string;
  children: ReactNode;
}) {
  return (
    <div className={`hud-dropdown hud-dropdown-${corner}`} data-nav-trap="menu" data-testid={testId} role="menu">
      <p className="kicker">{title}</p>
      <div className="hud-drop-list">{children}</div>
    </div>
  );
}

function HudClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time className="hud-clock" dateTime={now.toISOString()}>
      {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
    </time>
  );
}
