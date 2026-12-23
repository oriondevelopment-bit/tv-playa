# TV Playa

**An open-source smart TV, smartphone, and smartwatch companion, parental-control guardian, and TV control assistant by NOIC Survival LLC.**

**TV Playa — Powered by Grok. Super Intelligence, Not Just AI.**  
**Your Screen, Upgraded. Powered by Grok — Super Intelligence, Not Just AI.**

TV Playa is owned and published by **NOIC Survival LLC**. Grok (Grok AI / xAI, with SpaceX AI in the same super-intelligence family of positioning) is the co-branded intelligence layer inside the assistant and voice orb, not the rights holder.

TV Playa loads onto a smart TV as an app — **Samsung Tizen first** — and extends to phones and watches. It helps people find something worth watching across Prime Video, Netflix, Hulu, Apple TV, Angel Studios, and other apps, keeps the TV healthy, looks after the kids, and acts as a living-room admin assistant.

This repository is the **open-core public client**: a **testable Samsung Tizen TV Web App MVP** that also runs in a desktop browser with arrow-key remote emulation. The living-room UI is a **gamer-style HUD**: a wide-open cinema stage, translucent corner clusters, and cascading corner drop-down menus (not a wall-to-wall dashboard). Cloud super-intelligence orchestration, demographic/location/taste profiling, ad-serving, fraud, and OEM licensing APIs stay **private** with NOIC Survival LLC + Summit.

- **Company / owner:** NOIC Survival LLC
- **Intelligence layer:** Powered by Grok
- **Source:** https://github.com/oriondevelopment-bit/tv-playa
- **License:** Apache License 2.0 with the NOIC Survival LLC Mandatory Attribution & Terms and Conditions Addendum (see [License & Attribution](#open-source-license--attribution))

> **Legal ads boundary.** TV Playa never draws overlays on third-party streaming apps or broadcast TV advertisements. Every sponsored unit lives inside TV Playa's own UI and is labeled **Sponsored**.

---

## Quickstart (desktop browser)

You can exercise the full 10-foot UI without a Samsung TV.

```bash
npm install
npm test          # unit + component tests
npm run dev       # http://localhost:5173
```

Production-style build (this is also the Tizen widget payload):

```bash
npm run build
npm run preview   # http://localhost:4173
```

Headless smoke + screenshots (uses the system Chrome):

```bash
npm run verify:browser
```

### Remote / keyboard map

| Key | What it does |
|---|---|
| `ArrowUp` `ArrowDown` `ArrowLeft` `ArrowRight` | Move focus |
| `Enter` | Activate |
| `Backspace` or `Escape` | Back (Tizen `Return` is keyCode `10009`) |
| `?` | Toggle the on-screen key legend |

Click still works on desktop, but **navigate with the arrows** — that is the living-room path.

### Demo parental PIN

**`0000`**

Use it on **Nanny** to open parental settings. Change it in that screen; it is stored locally in this MVP.

### Demo Pro / Family Pass

Open **Pro**, then **Enable demo Pro**. Ads disappear, the assistant turn cap lifts, and Nanny shows live phone/watch alert previews. Toggle it off to return to the free, ad-supported tier. This is a local QA entitlement, not a store purchase.

Corner HUD auto-fades after **6 seconds** of no input on the open home stage (any arrow/click/mouse movement wakes it). It **never** auto-fades while a corner drop-down or drawer is open. Use **Lock HUD** (top-right System menu) to keep clusters visible. Idle ambient card: stop using the remote for **30 seconds** on the free tier to see the Sponsored idle creative.

**Corner drop-downs.** Open **Menu** (top-left) or **System** (top-right) and drive them with `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight`, `Enter`, and `Esc` to collapse back to the cinema stage.

- Top-left: Home Stage, Discover Genres, Continue Watching, TV Health, Nanny Mode, Pro / Family Pass
- Top-right: HUD Lock, **Minimal HUD**, Voice Mode, Nanny Quick Status, Privacy / opt-in consent, **Pair Phone / Watch Mic**, Pro/Free switcher, Grok Voice

Corners sit in **~5% TV-safe margins** so overscan never clips the HUD; about **80–90% of the stage stays open**.

**Grok Voice Orb** (bottom-right): idle / listening waveform / thinking / speaking, plus the active voice name and a mic-source badge (`Phone Relay · Wi-Fi`). A 1–2 line caption floats while listening or speaking. **Minimal HUD** strips Home to that orb (and a status dot) until any remote key.

**Pair Phone / Watch Mic.** QR + 6-character code. The phone or Apple Watch connects once over Wi-Fi/cloud to Grok Realtime Voice (`/v1/realtime`) with ephemeral tokens. No Bluetooth. This is the primary voice path: Samsung Tizen does not expose raw remote/TV mic audio to third-party web apps, and Bluetooth on TVs is audio-out.

**Grok Voice.** Ara (Warm), Rex (Crisp), Sal (Calm), Eve (Energetic), Leo (Deep). Pick one in the Assistant drawer or the System menu; it persists in local storage and shows on the orb. Preview uses the browser Web Speech / `speechSynthesis` fallback while the adapter is shaped for the xAI Grok Realtime Voice API.

Esc / Backspace from a drop-down, Discover, Health, Nanny, Assistant, or Pro collapses back to the open cinema stage.

---

## Package and sideload on a Samsung Smart TV

Requirements: [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) with the **TV Extension**, a Samsung TV in Developer Mode, and a Samsung certificate profile.

1. Build the widget tree:

   ```bash
   npm run build
   ```

   `dist/` now contains `index.html`, `config.xml`, `icon.png`, and hashed assets (`base: './'` so paths work inside a `.wgt`).

2. **Tizen Studio (GUI)**
   - File → Import → Tizen → *Tizen Web Project* (or create a TV Web App and replace its contents with `dist/`).
   - Confirm `config.xml` is at the project root (package `NOICTVPLYA`, app id `NOICTVPLYA.TVPlaya`).
   - Tools → Certificate Manager → Samsung certificate.
   - Right-click the project → **Build Signed Package**.
   - Connect the TV (Device Manager / `sdb connect <TV_IP>`) and **Run** / install the `.wgt`.

3. **CLI**

   ```bash
   tizen package -t wgt -s <YourCertProfile> -- ./dist
   sdb connect <TV_IP>
   tizen install -n TVPlaya.wgt -t <device-name>
   ```

4. On the TV: Settings → Support → Smart Hub / Developer (varies by year). Enable developer mode, pair with your PC IP, and reboot if prompted.

Tizen 5.5+ (2019 and newer) is the documented floor. The adapter talks to `tizen.tvinputdevice`, `tizen.application`, `tizen.systeminfo`, and `webapis.productinfo` when they exist, and falls back to realistic browser mocks when they do not.

---

## Project structure

```
docs/ARCHITECTURE.md    Open-core split, HUD, brand adapters
docs/MONETIZATION.md    Freemium, native ads, Summit hooks, dual-license
public/config.xml       Samsung Tizen widget manifest
public/icon.png         Launcher icon
src/core/               Platform-agnostic product logic (incl. Grok voice)
src/platforms/          Tizen + browser adapters, app-launch deep links
src/services/           Public Summit contract stubs (placement, consent, telemetry, taste)
src/ui/                 10-foot HUD, corner menus, spatial navigation
scripts/                Icon generator + headless browser verify
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before adding a platform. Read [docs/MONETIZATION.md](docs/MONETIZATION.md) before touching ads, IAP, or pricing.

---

## What this MVP does

| Surface | Behavior |
|---|---|
| **Home** | Full-bleed cinema stage (TV-safe ~5% margins) + corner HUD + drop-downs; Grok Voice Orb; Continue Watching; compact Sponsored banner (free tier) |
| **Discover** | Curated genres and personalized picks |
| **Continue** | Resume Prime Video, Netflix, Hulu, Apple TV, Angel Studios, and others via the app-launch adapter (mock modal in the browser) |
| **Health** | Storage/cache advisor, app/network hygiene, Tizen diagnostics, scan-card ad slot |
| **Nanny** | PIN, age-rating ceiling, bedtime / quiet hours, blocked genres/apps, activity log, phone/watch alert preview |
| **Assistant** | Grok Voice selector (Ara / Rex / Sal / Eve / Leo), Web Speech + keyboard, shopping via the affiliate layer |
| **Pro** | TV Playa Pro / Family Pass copy and a local demo entitlement toggle |

House ads promote **No One Is Coming** (book + off-grid app) from NOIC Survival LLC at [noicsurvival.com](https://noicsurvival.com) and are replaced by Summit-decided fill later without a UI rewrite. The public client never calls Summit; TV Playa’s closed-source backend does, HMAC-signed.

---

## Locked-in roadmap

1. **Samsung Tizen TV Web App MVP** ← you are here
2. Vizio SmartCast adapter + package
3. Sony / Google TV (Android TV) adapter
4. LG webOS adapter
5. Roku SceneGraph client
6. Amazon Fire TV adapter
7. iPhone companion (pairing, Nanny alerts, shopping handoff)
8. Android companion
9. Apple Watch + Wear OS (complications, haptic alerts)
10. Live Samsung Checkout IAP for Pro / Family Pass
11. Direct sponsor + CTV network fill (still first-party slots only)
12. Hospitality / OEM inbound dual-license packages

Day-to-day packaging and house-ad rotation can run autonomously. Pricing, brand order, ad-network contracts, legal copy, and B2B deals escalate to the owner — see [docs/MONETIZATION.md](docs/MONETIZATION.md).

---

## Open-Source License & Attribution

TV Playa is open source and free for people to use under the **Apache License,
Version 2.0**, together with the **NOIC Survival LLC Mandatory Attribution &
Terms and Conditions Addendum** in the [LICENSE](LICENSE) file.

If you use, modify, distribute, or incorporate TV Playa, in whole or in part,
you **must**:

1. **Tag and credit NOIC Survival LLC** as the creator and source of this open-source software; and
2. **Include in your own Terms and Conditions** (or Terms of Service, Terms of Use, or Legal Notices) a clear statement that you are using NOIC Survival LLC's open-source software, together with the direct GitHub repository URL: **https://github.com/oriondevelopment-bit/tv-playa**.

Required attribution block for your Terms and Conditions:

```
This product uses open-source software from NOIC Survival LLC
(TV Playa): https://github.com/oriondevelopment-bit/tv-playa
```

See [NOTICE](NOTICE) for the attribution notice.

---

Copyright 2026 NOIC Survival LLC
