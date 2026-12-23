# TV Playa Architecture

TV Playa is a multi-brand living-room OS companion by **NOIC Survival LLC**, **Powered by Grok**. Super intelligence, not just AI: the living-room HUD and assistant are public; the cloud brain is not. The first shippable client is a **Samsung Tizen TV Web App**. Every later TV brand and every companion (phone, watch) plugs into the same core through a **platform adapter**.

This document is the locked-in architecture for that expansion. It is written so a new platform can be added without rewriting Home, ads, parental controls, or monetization.

## Open-core split

**Official owner of TV Playa is NOIC Survival LLC.** Grok (Grok AI / xAI; SpaceX AI in marketing lineage only) is the co-branded intelligence layer. Summit is the private ad/analytics partner. This public repo does not ship Summit's bidder, profiler, or fraud stack.

| Public (this repo) | Private / proprietary (NOIC Survival LLC + Summit) |
|---|---|
| TV Playa gamer HUD client (10-foot UI, corner drop-downs, drawers) | Cloud super-intelligence orchestration |
| Brand adapters: Samsung Tizen, Vizio, Sony/Google TV, LG webOS, Roku, Fire TV | Demographic / location / taste profiling |
| Companion client shells (iPhone, Android, watches) | Ad-serving / bidding engine |
| Native **Sponsored** slots + affiliate router + house-ad fallback | Fraud / verification layer |
| Privacy-first hook interfaces in `src/services/summitContract.ts` | Streamer / OEM licensing APIs |

The public TV client **never calls Summit**. Only TV Playa’s closed-source backend talks to Summit server-to-server with HMAC (`X-Summit-Key` + `X-Summit-Signature`). Zero Summit secrets live in this repo. `src/services/summitContract.ts` is the exact JSON contract for the four hooks:

| Hook | Endpoint | Notes |
|---|---|---|
| Placement decide | `POST /api/v1/tvplaya/placements/decide` | Returns `decision_id`, 10-min `placement_token` (`ttl_sec: 600`), `creative.disclosure_label: "Sponsored"`, `tracking_url`, `viewability_rule`. If `nanny_mode_active \|\| kids_profile \|\| coppa_restricted`, fill is contextual-only family-safe. |
| Consent | `PUT /api/v1/tvplaya/households/{household_id}/consent` | `consent_version`, ads/taste/demographics/coarse-location opt-ins, nanny / kids / COPPA flags, `updated_at` |
| Events | `POST /api/v1/tvplaya/events` | Client may emit `impression`, `viewable_impression`, `dismiss`, `voice_engagement`, `qr_displayed`, `companion_handoff` only. Never trust the client for billable `qr_scan`, `affiliate_click`, or `iap_convert`. |
| Taste summary | `POST /api/v1/tvplaya/households/{household_id}/taste-summary` | Backend-to-backend batch: `window_days`, `genre_affinities`, `daypart_weights`, `active_platforms`, optional `opt_in_demographics` when opted in. Zero PII or streaming credentials. |

## Design principles

1. **Core is platform-agnostic.** Catalog, continue-watching, ads, affiliate routing, entitlement, parental policy, health advice, and the assistant live in `src/core`. They never import `tizen`, `webapis`, webOS, or Roku APIs.
2. **One adapter per device class.** Samsung Tizen, Vizio SmartCast, Sony / Google TV, LG webOS, Roku, Fire TV, desktop browser, iOS, Android, watchOS, and Wear OS each implement `PlatformAdapter`.
3. **Browser is a first-class runtime.** The Tizen adapter is wrapped with realistic mocks so the same build runs in a desktop browser for immediate testing.
4. **Native ads never leave TV Playa's own UI.** There is no overlay, pixel, or injection into Netflix, Prime Video, Hulu, broadcast HDMI, or any other third-party surface. Sponsored units are first-party components labeled **Sponsored**.
5. **Companions observe and command; the TV remains the source of living-room truth** for what is on screen, what is blocked, and which entitlement is active.

```
┌──────────────────────────────────────────────────────────────────┐
│                     Companion clients (planned)                  │
│   iPhone · Android · Apple Watch · Wear OS · future tablets      │
└───────────────────────────────┬──────────────────────────────────┘
                                │ pairing + alerts + remote
┌───────────────────────────────▼──────────────────────────────────┐
│                         TV Playa Core                            │
│  catalog · continue watching · ads · affiliate · entitlement     │
│  parental / nanny · health · assistant · activity log            │
└───────────────────────────────┬──────────────────────────────────┘
                                │ PlatformAdapter
        ┌────────────┬──────────┼──────────┬──────────┬───────────┐
        ▼            ▼          ▼          ▼          ▼           ▼
   Samsung Tizen  Vizio    Sony/Google   LG webOS    Roku      Fire TV
   (this MVP)     SmartCast    TV
        ▲
        └── desktop browser mocks (same build, same UI)
```

## Repository layout

```
src/core/           Domain logic shared by every future client
src/platforms/      PlatformAdapter + app-launch deep links + Tizen/browser shims
src/services/       Open-core Summit hook interfaces (public stubs)
src/ui/             10-foot living-room HUD, drop-downs, spatial nav, ad slots
public/config.xml   Samsung Tizen widget manifest (copied into dist/)
public/icon.png     Launcher icon
docs/               Architecture and monetization lock-in
```

The Samsung Tizen MVP is a Vite + TypeScript + React web app. React is an implementation detail of this client, not a requirement for future native shells (Roku SceneGraph, Android Leanback, SwiftUI). Those shells should call the same core contracts, ported or wrapped.

## Samsung Tizen (first platform)

Tizen TV Web Apps are packaged HTML/CSS/JS widgets.

| Piece | Where it lives | Notes |
|---|---|---|
| Widget manifest | `public/config.xml` | Package `NOICTVPLYA`, app id `NOICTVPLYA.TVPlaya`, profile `tv-samsung`, Tizen `5.5+` |
| Entry | `index.html` → `src/main.tsx` | Vite `base: './'` so asset URLs work inside a `.wgt` |
| Samsung Product API | `$WEBAPIS/webapis/webapis.js` | Injected only when `Tizen` is detected |
| Remote keys | `tizen.tvinputdevice` | `Return` (keyCode `10009`) is available by default; extra keys are registered in a batch |
| App launch | `tizen.application.launch` | Used to resume Prime Video, Netflix, Hulu, Apple TV, Angel Studios, and others |
| Diagnostics | `webapis.productinfo`, `tizen.systeminfo` | Model, firmware, DUID (redacted in UI), storage, network |

The Tizen adapter **never throws** when `window.tizen` / `window.webapis` are missing. It delegates to the browser mock so desktop testing is the default inner loop.

### Remote and keyboard contract

All clients must honor this input map:

| Input | Action |
|---|---|
| Arrow Up / Down / Left / Right | Spatial focus |
| Enter / OK | Activate |
| Backspace, Escape, Tizen `Return` (`10009`) | Back |
| Tizen `Exit` (`10182`) | Exit app from root, else back |
| Optional: Media Play/Pause, Color keys | Reserved for playback / shortcuts |

Spatial navigation is rectangle-based (nearest neighbor in the requested direction) with optional row scopes and modal focus traps. It is designed for a 10-foot living room: large hit targets, high-contrast focus rings, and no pointer requirement.

The Tizen client UI is a **gamer-style HUD**, not a dashboard: a full-bleed cinema stage in the center (~80–90% open) with **~5% TV-safe outer margins** so overscan never clips corner clusters. Cascading **corner drop-down menus** use D-pad + Enter + Esc. Top-left: Home Stage, Discover Genres, Continue Watching, TV Health, Nanny Mode, Pro / Family Pass. Top-right: HUD Lock, Minimal HUD, Voice Mode, Nanny Quick Status, Privacy/opt-in, Pair Phone / Watch Mic, Pro/Free switcher, Grok Voice. The HUD auto-fades after 6 seconds of idle on the open home stage and **never** auto-fades while a drop-down or drawer is open. **Minimal HUD** strips Home to the Grok Voice Orb / status dot until any remote key. Deeper modules open as glass drawers that collapse on Back.

A bottom-right **Grok Voice Orb** (idle, listening waveform, thinking, speaking) shows the active voice and mic source (`Phone Relay · Wi-Fi`) plus a 1–2 line caption. Preview uses Web Speech / `speechSynthesis`; `createGrokRealtimeAdapter` is the seam for xAI Grok Realtime Voice (`/v1/realtime`, ephemeral tokens). Choice persists in local storage (`tvplaya.grokVoice`).

### Voice path: QR / Wi-Fi Cloud Voice Relay (no Bluetooth)

Samsung Tizen **does not expose raw remote or TV microphone audio to third-party web apps**. Bluetooth on TVs is audio-out, not a mic-in pairing path for the web widget. The primary universal voice path is therefore **QR + 6-character code → phone or Apple Watch → Wi-Fi/cloud → Grok Realtime Voice**. The TV never needs a built-in mic. The same relay works on the way home.

## Platform adapter

`src/platforms/types.ts` is the contract future brands implement:

- `id` / `name` / `isNative`
- `registerRemoteKeys()`
- `launchApp(request)` — deep-link into a streaming app, or mock in browser
- `getDiagnostics()`, `getStorageHealth()`, `getNetworkHealth()`
- `exitApp()`

App launch is **best-effort and brand-specific**:

1. Prefer the native app id for the current TV year (Samsung 2020+ numeric IDs, webOS app ids, Android package names, Roku content-ids).
2. Fall back to an HTTPS watch URL the companion phone can open.
3. In the desktop browser, **do not navigate away**. Record a simulated launch so Continue Watching and QA stay on-device.

TV Playa is a companion and launcher, not a video player. It does not re-encode or proxy streams from Netflix, Prime Video, or any other service.

## Shared product surfaces

These screens are owned by core + UI and must behave the same on every TV brand:

| Surface | Responsibility |
|---|---|
| Home | Hero continue-watching, sponsored hero slot, rails |
| Discover | Genre browse + personalized recommendations |
| Continue Watching | Cross-app resume list |
| Health | Storage/cache advisor, app/network hygiene, system diagnostics |
| Nanny | PIN gate, rating ceiling, bedtime, blocks, activity, alert preview |
| Assistant | Voice + text intents (watch, remind, message, shop) |
| Pro | TV Playa Pro / Family Pass entitlement + demo toggle |

Ads, shopping links, and assistant shopping intents all pass through the **affiliate router**. Native slots call `fillNativeSlot` with a `PlacementDecision` from **TV Playa’s backend** (never Summit from the device). House creatives fill when the decision is `house` / `contextual` or family-safe mode is on. The ad engine reads entitlement: if Pro / Family Pass is active, native slots render nothing.

## Companion architecture (phones and watches)

Companions are not in this MVP binary. The lock-in for when they ship:

### Pairing

- TV shows a QR code + 6-character pairing code in System / Assistant (**Pair Phone / Watch Mic**).
- Phone / watch connects over Wi-Fi/cloud to Grok Realtime Voice. No Bluetooth pairing.
- One Family Pass can pair multiple TVs and multiple guardians.

### Transport

| Channel | Use |
|---|---|
| Local WebSocket / HTTP | Same-home remote, now-playing, PIN unlock |
| Push (APNs / FCM / Wear) | Nanny alerts when a child hits a block, bedtime, or rating ceiling |
| Watch complications / tiles | Quiet-hours state, “now watching”, unread alerts |

### Alert policy

- **Free tier:** in-TV preview of what a phone/watch alert would say. Nothing leaves the TV.
- **Pro / Family Pass:** real-time alerts to paired phones and watches. This is the Nanny Mode product, not an advertising channel.

Companions may command the TV (pause-worthy “heads up”, bedtime lock, launch a title). They must not draw ads on top of another app’s playback.

### Platform notes for later clients

| Client | Shell | Adapter notes |
|---|---|---|
| Vizio SmartCast | HTML5 app in SmartCast runtime | Map D-pad; use SmartCast app-launch URIs |
| Sony / Google TV | Android / Kotlin Leanback or WebView | Android TV input + `Intent` launches |
| LG webOS | Enact / web app + `appinfo.json` | `luna://` services, Magic Remote + D-pad |
| Roku | SceneGraph | Port UI; keep core as a shared spec until a Roku-safe runtime exists |
| Fire TV | Android TV | Same as Google TV with Amazon appstore IAP |
| iPhone | SwiftUI | Pairing, alerts, shopping handoff, voice |
| Android | Kotlin | Same |
| Apple Watch / Wear OS | Watch app | Complications + haptic Nanny alerts |

IAP fulfillment is per store (Samsung Checkout, Google Play Billing, App Store, Amazon). Entitlement in core stays a single `EntitlementState` so UI and ads do not care which store charged the card.

## Security and privacy (MVP)

- Parental PIN is stored locally (hashed in later releases; demo PIN is documented for testers).
- DUID / device identifiers from Tizen are shown redacted and never sent in this MVP.
- Continue Watching and activity logs stay on-device until a companion backend exists.
- Affiliate URLs may include `utm_*` and `ref=tvplaya` campaign tags only.
- Summit is reached only by TV Playa’s backend (HMAC). The public client sends display events and consent; taste summaries are backend-to-backend. Never DUID, emails, or watch-history titles.

## Testing matrix

| Runtime | How |
|---|---|
| Unit / component | `npm test` (Vitest + Testing Library) |
| Desktop living-room | `npm run dev` — arrow keys emulate the remote |
| Headless smoke | `npm run verify:browser` |
| Samsung TV | Build `dist/`, package `.wgt`, sideload via Tizen Studio / `sdb` |

Future platform adapters should land with the same unit tests against `PlatformAdapter` fakes plus one on-device smoke checklist.
