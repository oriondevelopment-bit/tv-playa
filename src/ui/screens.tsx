import { useState } from "react";
import { resolveSlot, type ResolvedAd } from "../core/ads";
import {
  FREE_ASSISTANT_TURNS,
  answerAssistant,
  canUseAssistant,
  remainingTurns,
  type AssistantResult,
} from "../core/assistant";
import {
  GENRES,
  RATING_RANK,
  TITLES,
  initialsFor,
  recommendFor,
  titlesInGenre,
  type GenreId,
  type Title,
} from "../core/catalog";
import { PRO_BENEFITS, isPro, type EntitlementState, type PlanId } from "../core/entitlement";
import { scoreHygiene, type NetworkReport, type SecurityFinding, type StorageReport, type TvDiagnostics } from "../core/health";
import {
  RATING_OPTIONS,
  describeReasons,
  evaluateTitle,
  filterTitles as filterByParental,
  type ParentalSettings,
} from "../core/parental";
import type { ActivityEvent, AlertPreview } from "../core/activity";
import type { HydratedContinue } from "../core/continueWatching";
import { STREAMING_APPS, appName, launchLabel } from "../platforms/apps";
import { AdSlot } from "./AdSlot";
import { PinPad } from "./PinPad";
import { Focusable, PosterArt } from "./SpatialNav";

export function HomeScreen({
  continueWatching,
  entitlement,
  recommendations,
  onResume,
  onOpenTitle,
  onOpenAd,
}: {
  continueWatching: HydratedContinue[];
  entitlement: EntitlementState;
  recommendations: Title[];
  onResume: (title: Title) => void;
  onOpenTitle: (title: Title) => void;
  onOpenAd: (ad: ResolvedAd) => void;
}) {
  const hero = continueWatching[0];
  const ad = resolveSlot("home-hero", entitlement);
  return (
    <div>
      <div className={ad ? "hero-grid" : "hero-grid solo"}>
        <section className="panel">
          <p className="kicker">Continue watching</p>
          {hero ? (
            <>
              <h1>{hero.title.name}</h1>
              <p className="lede">
                {hero.episodeLabel} · {hero.minutesLeft} min left · {appName(hero.title.app)}
              </p>
              <div className="progress">
                <span style={{ width: `${Math.round(hero.progress * 100)}%` }} />
              </div>
              <div className="row-actions">
                <Focusable navId="home-resume" preferred className="btn primary" onClick={() => onResume(hero.title)}>
                  {launchLabel(hero.title)}
                </Focusable>
                <Focusable navId="home-details" className="btn" onClick={() => onOpenTitle(hero.title)}>
                  Details
                </Focusable>
              </div>
            </>
          ) : (
            <h1>Nothing in progress. Discover something.</h1>
          )}
        </section>
        {ad ? <AdSlot ad={ad} navId="home-ad" onActivate={onOpenAd} /> : null}
      </div>
      <Rail title="Still on this TV" items={continueWatching.map((item) => item.title)} onOpen={onOpenTitle} />
      <Rail title="Because this room watches drama & family" items={recommendations} onOpen={onOpenTitle} />
    </div>
  );
}

export function DiscoverScreen({
  settings,
  watchedIds,
  onOpenTitle,
}: {
  settings: ParentalSettings;
  watchedIds: string[];
  onOpenTitle: (title: Title) => void;
}) {
  const [genre, setGenre] = useState<GenreId | "all">("all");
  const visible = filterByParental(TITLES, settings);
  const items = genre === "all" ? recommendFor(watchedIds, 12).filter((title) => visible.includes(title)) : titlesInGenre(genre).filter((title) => visible.includes(title));
  return (
    <div>
      <p className="kicker">Genre discovery</p>
      <h1>What this room actually finishes</h1>
      <p className="lede">Personalized from Continue Watching, then filtered by Nanny rules.</p>
      <div className="chips">
        <Focusable navId="genre-all" preferred={genre === "all"} className="chip" onClick={() => setGenre("all")}>
          For you
        </Focusable>
        {GENRES.map((item) => (
          <Focusable key={item.id} navId={`genre-${item.id}`} className="chip" onClick={() => setGenre(item.id)}>
            {item.label}
          </Focusable>
        ))}
      </div>
      <div className="grid-cards">
        {items.map((title, index) => (
          <TitlePoster key={title.id} title={title} navId={`disc-${title.id}`} preferred={index === 0} onOpen={onOpenTitle} />
        ))}
      </div>
    </div>
  );
}

export function ContinueScreen({
  items,
  onResume,
  onOpenTitle,
}: {
  items: HydratedContinue[];
  onResume: (title: Title) => void;
  onOpenTitle: (title: Title) => void;
}) {
  return (
    <div>
      <p className="kicker">Cross-app resume</p>
      <h1>Continue Watching</h1>
      <p className="lede">Prime Video, Netflix, Hulu, Apple TV, Angel Studios, and the rest of this household’s apps — one list.</p>
      <div className="list">
        {items.map((item, index) => (
          <div key={item.titleId} className="log-item">
            <div>
              <strong>{item.title.name}</strong>
              <div className="meta">
                {appName(item.title.app)} · {item.episodeLabel} · {item.minutesLeft} min left
              </div>
              <div className="progress">
                <span style={{ width: `${Math.round(item.progress * 100)}%` }} />
              </div>
            </div>
            <div className="row-actions">
              <Focusable
                navId={`cw-resume-${item.titleId}`}
                preferred={index === 0}
                className="btn primary"
                onClick={() => onResume(item.title)}
              >
                Resume
              </Focusable>
              <Focusable navId={`cw-open-${item.titleId}`} className="btn" onClick={() => onOpenTitle(item.title)}>
                Details
              </Focusable>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HealthScreen({
  diagnostics,
  storage,
  network,
  findings,
  entitlement,
  scanning,
  onScan,
  onOpenAd,
}: {
  diagnostics: TvDiagnostics;
  storage: StorageReport;
  network: NetworkReport;
  findings: SecurityFinding[];
  entitlement: EntitlementState;
  scanning: boolean;
  onScan: () => void;
  onOpenAd: (ad: ResolvedAd) => void;
}) {
  const ad = resolveSlot("scan-card", entitlement);
  const score = scoreHygiene(findings);
  const primary = storage.volumes[0];
  const used = primary && primary.totalGb ? Math.round((primary.usedGb / primary.totalGb) * 100) : 0;
  return (
    <div>
      <p className="kicker">{diagnostics.native ? "Live Tizen telemetry" : "Mock Tizen telemetry"}</p>
      <h1>TV health & hygiene</h1>
      <p className="lede">
        {diagnostics.brand} {diagnostics.model} · Tizen {diagnostics.tizenVersion} · firmware {diagnostics.firmware}
      </p>
      <div className="stat-grid">
        <div className="stat">
          Hygiene score
          <b>{score}</b>
        </div>
        <div className="stat">
          Storage
          <b>{used}%</b>
        </div>
        <div className="stat">
          Network
          <b>{network.connected ? "Up" : "Down"}</b>
        </div>
      </div>
      <div className="meter">
        <span style={{ width: `${used}%` }} />
      </div>
      <div className="row-actions">
        <Focusable navId="health-scan" preferred className="btn primary" onClick={onScan}>
          {scanning ? "Scanning…" : "Run optimization scan"}
        </Focusable>
      </div>
      <h2 style={{ marginTop: "1.2rem" }}>Storage / cache advisor</h2>
      <ul className="lede">
        {storage.advice.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h2>App & network hygiene</h2>
      <div className="findings">
        {findings.map((finding) => (
          <div key={finding.id} className="finding">
            <div className={`sev ${finding.severity}`}>{finding.severity}</div>
            <div>
              <strong>{finding.title}</strong>
              <div className="meta">{finding.detail}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="meta">
        IP {network.ip} · gateway {network.gateway} · DNS {network.dns} · DUID {diagnostics.duidRedacted}
      </p>
      {ad ? (
        <div style={{ marginTop: "1rem" }}>
          <AdSlot ad={ad} navId="health-ad" onActivate={onOpenAd} />
        </div>
      ) : null}
    </div>
  );
}

export function NannyScreen({
  unlocked,
  error,
  settings,
  activity,
  entitlement,
  lastAlert,
  onUnlock,
  onChange,
  onPreview,
}: {
  unlocked: boolean;
  error?: string;
  settings: ParentalSettings;
  activity: ActivityEvent[];
  entitlement: EntitlementState;
  lastAlert: AlertPreview | null;
  onUnlock: (pin: string) => void;
  onChange: (next: ParentalSettings) => void;
  onPreview: (event: ActivityEvent) => void;
}) {
  if (!unlocked) {
    return (
      <section className="panel" data-nav-trap="true">
        <p className="kicker">Parental controls</p>
        <PinPad onSubmit={onUnlock} error={error} />
      </section>
    );
  }

  const live = isPro(entitlement);
  return (
    <div>
      <p className="kicker">Nanny Mode</p>
      <h1>Household rules for this TV</h1>
      <p className="lede">
        On-TV locks are free. Real-time phone and watch alerts are Pro / Family Pass.
      </p>
      <h2>Age-rating ceiling</h2>
      <div className="chips">
        {RATING_OPTIONS.map((rating, index) => (
          <Focusable
            key={rating}
            navId={`rate-${rating}`}
            preferred={index === 0}
            className="chip"
            onClick={() => onChange({ ...settings, ratingCeiling: rating })}
          >
            {rating}
            {RATING_RANK[rating] === RATING_RANK[settings.ratingCeiling] ? " · on" : ""}
          </Focusable>
        ))}
      </div>
      <h2>Bedtime / quiet hours</h2>
      <p className="lede">
        {settings.quietHours.enabled
          ? `${settings.quietHours.start} – ${settings.quietHours.end} (wraps midnight)`
          : "Quiet hours off"}
      </p>
      <div className="row-actions">
        <Focusable
          navId="quiet-toggle"
          className="btn"
          onClick={() =>
            onChange({
              ...settings,
              quietHours: { ...settings.quietHours, enabled: !settings.quietHours.enabled },
            })
          }
        >
          {settings.quietHours.enabled ? "Disable quiet hours" : "Enable quiet hours"}
        </Focusable>
        <Focusable
          navId="quiet-early"
          className="btn"
          onClick={() => onChange({ ...settings, quietHours: { ...settings.quietHours, start: "20:00" } })}
        >
          Start 20:00
        </Focusable>
        <Focusable
          navId="quiet-late"
          className="btn"
          onClick={() => onChange({ ...settings, quietHours: { ...settings.quietHours, start: "22:00" } })}
        >
          Start 22:00
        </Focusable>
      </div>
      <h2>Blocked apps</h2>
      <div className="chips">
        {Object.values(STREAMING_APPS).map((app) => {
          const on = settings.blockedApps.includes(app.id);
          return (
            <Focusable
              key={app.id}
              navId={`block-app-${app.id}`}
              className="chip"
              onClick={() => {
                const blockedApps = on
                  ? settings.blockedApps.filter((id) => id !== app.id)
                  : [...settings.blockedApps, app.id];
                onChange({ ...settings, blockedApps });
              }}
            >
              {app.name}
              {on ? " · blocked" : ""}
            </Focusable>
          );
        })}
      </div>
      <h2>Blocked genres</h2>
      <div className="chips">
        {GENRES.map((genre) => {
          const on = settings.blockedGenres.includes(genre.id);
          return (
            <Focusable
              key={genre.id}
              navId={`block-genre-${genre.id}`}
              className="chip"
              onClick={() => {
                const blockedGenres = on
                  ? settings.blockedGenres.filter((id) => id !== genre.id)
                  : [...settings.blockedGenres, genre.id];
                onChange({ ...settings, blockedGenres });
              }}
            >
              {genre.label}
              {on ? " · blocked" : ""}
            </Focusable>
          );
        })}
      </div>
      <h2>Recent watch activity</h2>
      <div className="list">
        {activity.slice(0, 8).map((event) => (
          <Focusable
            key={event.id}
            navId={`act-${event.id}`}
            className="log-item"
            onClick={() => onPreview(event)}
          >
            <div>
              <strong>{event.title}</strong>
              <div className="meta">{event.detail}</div>
            </div>
            <span className="badge">{event.kind}</span>
          </Focusable>
        ))}
      </div>
      {lastAlert ? (
        <div>
          <h2>{lastAlert.headline}</h2>
          <p className="lede">{lastAlert.body}</p>
          <div className="alert-preview">
            <div className="device-card">
              <div className="kicker">iPhone / Android</div>
              {lastAlert.phone}
            </div>
            <div className="device-card watch">
              <div className="kicker">Watch</div>
              {lastAlert.watch}
            </div>
          </div>
          <p className="meta">{live ? "Pro demo: treated as a live send." : "Free tier preview only."}</p>
        </div>
      ) : null}
    </div>
  );
}

export function AssistantScreen({
  continueWatching,
  entitlement,
  used,
  onUse,
}: {
  continueWatching: HydratedContinue[];
  entitlement: EntitlementState;
  used: number;
  onUse: () => void;
}) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [turns, setTurns] = useState<{ role: "user" | "bot"; text: string }[]>([
    {
      role: "bot",
      text: "I’m the living-room admin. Ask what to watch, what you left off, to ping the kids, or to shop NOIC Survival checklists.",
    },
  ]);

  const remaining = remainingTurns(used, entitlement);
  const allowed = canUseAssistant(used, entitlement);

  const speak = (result: AssistantResult) => {
    setTurns((current) => [...current, { role: "bot", text: result.spoken }]);
  };

  const submit = (raw: string) => {
    const value = raw.trim();
    if (!value) return;
    if (!allowed) {
      setTurns((current) => [
        ...current,
        { role: "user", text: value },
        { role: "bot", text: `Free tier includes ${FREE_ASSISTANT_TURNS} turns. Enable demo Pro for unlimited help.` },
      ]);
      setText("");
      return;
    }
    onUse();
    setTurns((current) => [...current, { role: "user", text: value }]);
    const result = answerAssistant({ text: value, continueWatching, entitlement });
    speak(result);
    if (result.link) {
      setTurns((current) => [
        ...current,
        { role: "bot", text: `${result.link?.disclosure}: ${result.link?.url}` },
      ]);
    }
    if (result.messagePreview) {
      setTurns((current) => [
        ...current,
        { role: "bot", text: `Draft to ${result.messagePreview?.to}: “${result.messagePreview?.body}”` },
      ]);
    }
    setText("");
  };

  const listen = () => {
    const Speech =
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition ||
      (window as unknown as { SpeechRecognition?: new () => SpeechRec }).SpeechRecognition;
    if (!Speech) {
      setTurns((current) => [
        ...current,
        { role: "bot", text: "This browser has no Web Speech API. Type a prompt or use a quick chip — Tizen TVs with speech will bind here." },
      ]);
      return;
    }
    const rec = new Speech();
    rec.lang = "en-US";
    rec.onresult = (event: SpeechRecEvent) => {
      const said = event.results[0]?.[0]?.transcript ?? "";
      setListening(false);
      submit(said);
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const prompts = ["What should I watch?", "What was I watching?", "Text the kids bedtime", "Order a water filter"];

  return (
    <div className="assistant">
      <div>
        <p className="kicker">Conversational companion</p>
        <h1>Admin assistant</h1>
        <p className="meta">Turns left: {remaining === "unlimited" ? "Unlimited (Pro)" : remaining}</p>
        <div className="transcript">
          {turns.map((turn, index) => (
            <div key={`${turn.role}-${index}`} className={`bubble ${turn.role}`}>
              {turn.text}
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="chips">
          {prompts.map((prompt, index) => (
            <Focusable key={prompt} navId={`ask-${index}`} preferred={index === 0} className="chip" onClick={() => submit(prompt)}>
              {prompt}
            </Focusable>
          ))}
        </div>
        <div className="composer">
          <input
            aria-label="Ask TV Playa"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit(text);
            }}
            placeholder="Ask from the couch…"
          />
          <Focusable navId="ask-send" className="btn primary" onClick={() => submit(text)}>
            Send
          </Focusable>
          <Focusable navId="ask-mic" className="btn" onClick={listen}>
            {listening ? "Listening…" : "Voice"}
          </Focusable>
        </div>
      </div>
    </div>
  );
}

export function ProScreen({
  entitlement,
  onSetPlan,
}: {
  entitlement: EntitlementState;
  onSetPlan: (plan: PlanId) => void;
}) {
  const pro = isPro(entitlement);
  return (
    <div>
      <p className="kicker">Freemium</p>
      <h1>TV Playa Pro / Family Pass</h1>
      <p className="lede">
        Free keeps the living-room companion and native Sponsored house ads. Pro hides ads, sends Nanny alerts to
        phone and watch, lifts the assistant cap, and syncs multiple TVs. This screen’s toggle is a local demo for QA —
        live Samsung Checkout IAP ships later.
      </p>
      <div className="stat-grid">
        {PRO_BENEFITS.map((benefit) => (
          <div key={benefit.id} className="stat">
            {benefit.title}
            <b style={{ fontSize: "1rem", fontWeight: 500 }}>{benefit.copy}</b>
          </div>
        ))}
      </div>
      <div className="row-actions">
        <Focusable navId="pro-on" preferred className="btn primary" onClick={() => onSetPlan("family")}>
          Enable demo Pro
        </Focusable>
        <Focusable navId="pro-off" className="btn" onClick={() => onSetPlan("free")}>
          Back to free (ads on)
        </Focusable>
      </div>
      <p className="meta" data-testid="entitlement-state">
        Current plan: {entitlement.plan}
        {entitlement.demo ? " · demo" : ""} {pro ? "· ads hidden" : "· Sponsored slots visible"}
      </p>
    </div>
  );
}

export function TitleScreen({
  title,
  settings,
  now,
  onResume,
  onBack,
}: {
  title: Title;
  settings: ParentalSettings;
  now: Date;
  onResume: (title: Title) => void;
  onBack: () => void;
}) {
  const decision = evaluateTitle(title, settings, now);
  return (
    <div className="hero-grid solo">
      <section className="panel">
        <p className="kicker">{appName(title.app)}</p>
        <h1>{title.name}</h1>
        <p className="lede">{title.synopsis}</p>
        <p className="meta">
          <span className="badge">{title.rating}</span>
          <span className="badge">{title.year}</span>
          <span className="badge">{title.minutes} min</span>
        </p>
        {decision.allowed ? (
          <div className="row-actions">
            <Focusable navId="title-resume" preferred className="btn primary" onClick={() => onResume(title)}>
              {launchLabel(title)}
            </Focusable>
            <Focusable navId="title-back" className="btn" onClick={onBack}>
              Back
            </Focusable>
          </div>
        ) : (
          <div>
            <p className="lede">Nanny blocked this launch: {describeReasons(decision.reasons)}.</p>
            <Focusable navId="title-back" preferred className="btn" onClick={onBack}>
              Back
            </Focusable>
          </div>
        )}
      </section>
    </div>
  );
}

function Rail({
  title,
  items,
  onOpen,
}: {
  title: string;
  items: Title[];
  onOpen: (title: Title) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <div className="section-head">
        <h2>{title}</h2>
      </div>
      <div className="rail-row">
        {items.map((item) => (
          <TitlePoster key={item.id} title={item} navId={`rail-${title}-${item.id}`} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

function TitlePoster({
  title,
  navId,
  preferred,
  onOpen,
}: {
  title: Title;
  navId: string;
  preferred?: boolean;
  onOpen: (title: Title) => void;
}) {
  return (
    <Focusable navId={navId} preferred={preferred} className="poster-card" onClick={() => onOpen(title)}>
      <PosterArt accent={title.accent} initials={initialsFor(title.name)} name={title.name} />
      <span className="label">
        {appName(title.app)} · {title.rating}
      </span>
    </Focusable>
  );
}

export function IdleOverlay({
  entitlement,
  onDismiss,
  onOpenAd,
}: {
  entitlement: EntitlementState;
  onDismiss: () => void;
  onOpenAd: (ad: ResolvedAd) => void;
}) {
  const ad = resolveSlot("ambient-idle", entitlement);
  return (
    <div className="overlay" data-nav-trap="true">
      <div className="overlay-card">
        {ad ? (
          <AdSlot ad={ad} navId="idle-ad" onActivate={onOpenAd} />
        ) : (
          <section className="panel">
            <p className="kicker">Ambient</p>
            <h2>TV Playa Pro is holding the idle screen</h2>
            <p className="lede">No Sponsored card — ads stay off while Family Pass is active.</p>
          </section>
        )}
        <div className="row-actions">
          <Focusable navId="idle-dismiss" preferred className="btn" onClick={onDismiss}>
            Back to TV Playa
          </Focusable>
        </div>
      </div>
    </div>
  );
}

export function LaunchModal({
  message,
  target,
  onClose,
}: {
  message: string;
  target: string;
  onClose: () => void;
}) {
  return (
    <div className="overlay" data-nav-trap="true">
      <section className="panel overlay-card">
        <p className="kicker">App launch adapter</p>
        <h2>Resume in another app</h2>
        <p className="lede">{message}</p>
        <p className="meta">{target}</p>
        <p className="meta">
          TV Playa launches the streamer, then gets out of the way. It never overlays that app’s ads or playback.
        </p>
        <Focusable navId="launch-close" preferred className="btn primary" onClick={onClose}>
          Stay in TV Playa
        </Focusable>
      </section>
    </div>
  );
}

export function filteredContinue(items: HydratedContinue[], settings: ParentalSettings): HydratedContinue[] {
  const allowed = new Set(filterByParental(items.map((item) => item.title), settings).map((title) => title.id));
  return items.filter((item) => allowed.has(item.title.id));
}

interface SpeechRec {
  lang: string;
  start(): void;
  onresult: ((event: SpeechRecEvent) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecEvent {
  results: { [index: number]: { [index: number]: { transcript: string } } };
}
