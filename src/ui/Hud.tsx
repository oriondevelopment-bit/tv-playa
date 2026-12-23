import { useEffect, useState, type CSSProperties } from "react";
import { resolveSlot, type ResolvedAd } from "../core/ads";
import { GENRES, initialsFor, type GenreId, type Title } from "../core/catalog";
import { isPro, type EntitlementState } from "../core/entitlement";
import { isWithinQuietHours, type ParentalSettings } from "../core/parental";
import type { HydratedContinue } from "../core/continueWatching";
import { scoreHygiene, type SecurityFinding } from "../core/health";
import { appName, launchLabel } from "../platforms/apps";
import { AdSlot } from "./AdSlot";
import { Focusable, PosterArt } from "./SpatialNav";

export type OverlayId = "home" | "discover" | "continue" | "health" | "nanny" | "assistant" | "pro" | "title";

const NAV_PILLS: { id: OverlayId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "discover", label: "Discover" },
  { id: "health", label: "Health" },
  { id: "nanny", label: "Nanny" },
  { id: "pro", label: "Pro" },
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
        </div>
      ) : (
        <div className="cinema-lower">
          <h1>TV Playa</h1>
          <p className="cinema-meta">Pick something from Continue Watching.</p>
        </div>
      )}
    </div>
  );
}

export function HudTopLeft({
  platformName,
  screen,
  onNav,
}: {
  platformName: string;
  screen: OverlayId;
  onNav: (id: OverlayId) => void;
}) {
  return (
    <section className="hud-cluster hud-tl" aria-label="Navigation">
      <p className="wordmark">
        TV <span>Playa</span>
      </p>
      <p className="eyebrow">{platformName}</p>
      <div className="hud-pills">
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
    </section>
  );
}

export function HudTopRight({
  entitlement,
  parental,
  findings,
  locked,
  onToggleLock,
}: {
  entitlement: EntitlementState;
  parental: ParentalSettings;
  findings: SecurityFinding[];
  locked: boolean;
  onToggleLock: () => void;
}) {
  const pro = isPro(entitlement);
  const quiet = isWithinQuietHours(parental.quietHours);
  const score = scoreHygiene(findings);
  return (
    <section className="hud-cluster hud-tr" aria-label="Status">
      <HudClock />
      <div className="hud-status-row">
        <span className={`hud-badge ${pro ? "is-pro" : ""}`}>{pro ? "Pro" : "Free"}</span>
        <span className={`hud-badge ${quiet ? "is-warn" : ""}`}>
          Nanny {quiet ? "quiet hours" : parental.ratingCeiling}
        </span>
        <span className="hud-badge">Health {score}</span>
      </div>
      <Focusable
        navId="hud-lock"
        scope="hud-tr"
        className={`hud-lock ${locked ? "is-on" : ""}`}
        aria-pressed={locked}
        onClick={onToggleLock}
      >
        {locked ? "HUD locked" : "Lock HUD"}
      </Focusable>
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
  const visible =
    genre === "all" ? items : items.filter((item) => item.title.genre === genre);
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
  onAssistant,
  onOpenAd,
}: {
  entitlement: EntitlementState;
  onAssistant: () => void;
  onOpenAd: (ad: ResolvedAd) => void;
}) {
  const ad = resolveSlot("home-hero", entitlement);
  return (
    <section className="hud-cluster hud-br" aria-label="Companion">
      <Focusable navId="nav-assistant" scope="hud-br" className="btn primary hud-ask" onClick={onAssistant}>
        Assistant
      </Focusable>
      <p className="hud-ask-hint">Voice &amp; text companion</p>
      {ad ? <AdSlot ad={ad} navId="home-ad" compact onActivate={onOpenAd} /> : null}
    </section>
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
