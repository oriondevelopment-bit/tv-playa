# TV Playa Monetization & Autonomous Operations

Locked-in commercial model for **TV Playa by NOIC Survival LLC**, **Powered by Grok**. Super intelligence, not just AI — the public HUD is open-core; the money engine behind native Sponsored fill is not.

TV Playa is free to install and useful on day one. Revenue is earned **inside TV Playa's own UI** and through licenses of the software itself. TV Playa does **not** overlay, replace, or intercept advertisements that belong to Netflix, Prime Video, Hulu, Apple TV, Angel Studios, broadcast / HDMI live TV, or any other third-party app.

Every paid impression in the product is a first-party component labeled **Sponsored**.

## Open-core commercial split

| Ships in this public repo | Stays private (NOIC Survival LLC + Summit) |
|---|---|
| HUD client, brand adapters, companion shells | Cloud super-intelligence orchestration |
| Native Sponsored slot UI + house-ad fallback | Demographic / location / taste profiling |
| Affiliate router + Freemium / IAP client toggle | Ad-serving / bidding engine |
| Four privacy-first hook interfaces (`src/services/summitContract.ts`) | Fraud / verification layer |
| Consent & Nanny flags collected on-device | Streamer / OEM licensing APIs |

The public client talks **only** to TV Playa’s closed-source backend. That backend calls Summit with HMAC `X-Summit-Key` + `X-Summit-Signature`:

1. `POST /api/v1/tvplaya/placements/decide` — `decision_id`, 10-minute `placement_token`, `ttl_sec: 600`, Sponsored creative + `tracking_url` + `viewability_rule`. Hard family-safe mode when `nanny_mode_active || kids_profile || coppa_restricted`.
2. `PUT /api/v1/tvplaya/households/{household_id}/consent` — versioned opt-ins + nanny/kids/COPPA flags.
3. `POST /api/v1/tvplaya/events` — client display events only (`impression`, `viewable_impression`, `dismiss`, `voice_engagement`, `qr_displayed`, `companion_handoff`). Billable `qr_scan`, `affiliate_click`, and `iap_convert` are confirmed server-side.
4. `POST /api/v1/tvplaya/households/{household_id}/taste-summary` — backend-to-backend genre affinities, daypart weights, active platforms; optional demographics only when opted in; zero PII.

Official ownership remains **NOIC Survival LLC**. Grok AI / xAI (SpaceX AI in positioning copy only) is the intelligence co-brand on the assistant, not a rights holder of TV Playa.

## Core engine: Freemium + IAP

### Free tier (default)

The full living-room companion:

- 10-foot Home, genre discovery, and cross-app Continue Watching
- TV health, storage/cache advisor, and hygiene checks
- Conversational assistant with a daily turn budget
- Parental controls on the TV, with **preview-only** phone/watch alerts
- Native sponsored slots + affiliate / shopping link router

### TV Playa Pro / Family Pass (IAP)

A single household entitlement, sold per store (Samsung Checkout first; Play / App Store / Amazon later):

| Entitlement | What it unlocks |
|---|---|
| **Ad-free living room** | All native Sponsored slots hide immediately |
| **Nanny / parental alerts** | Real-time phone and watch alerts (bedtime, rating ceiling, blocked app, quiet hours) |
| **Unlimited assistant** | No daily turn cap on voice / text admin help |
| **Multi-TV sync** | Continue Watching, PIN policy, and blocks follow the household |

Family Pass is the same entitlement with a household seat count (multiple TVs + multiple guardians). Pricing, trial length, and store SKUs are **owner decisions** (see Autonomous ops). This repo ships a **local demo toggle** so both tiers can be tested without a live IAP round-trip.

### What IAP is not

- Not a video subscription. TV Playa does not resell Netflix, Prime, or any streamer.
- Not a required unlock for safety-critical on-TV parental PIN locks. Basic on-TV Nanny settings stay on the free tier so a household can protect kids without paying. Live off-TV alerts are the Pro upgrade.

## Free-tier revenue layer

### 1. Affiliate & shopping link router

A single router (`src/core/affiliate.ts`) owns every outbound commerce URL:

- Show / season deep links that we are paid to promote (when a partner program exists)
- Shopping recommendations from the assistant (“order a water filter”, “get the book”)
- House promotions for **No One Is Coming** (book + app) by NOIC Survival LLC

Rules:

- One builder, one disclosure path, campaign tags (`utm_source=tvplaya`, `ref=tvplaya`)
- Assistant shopping **never silently charges a card** in-app in this model. It routes a labeled link the user (or a phone companion) confirms.
- Partners can be swapped by config without touching UI.

### 2. Legal native in-app ad slots

Config-driven slots render **only** in TV Playa chrome:

| Slot id | Surface | Default creative |
|---|---|---|
| `home-hero` | Ultra-compact HUD banner | *No One Is Coming — Book + Off-Grid App* |
| `ambient-idle` | Idle / ambient card after inactivity | *Stay Ready & Connected Off-Grid* (app) |
| `scan-card` | Health / optimization scan | *When the Grid Goes Down, No One Is Coming* (book) |

Defaults are **house ads** for NOIC Survival LLC at [noicsurvival.com](https://noicsurvival.com): paperback + 1 year of the off-grid app / Radar / Atas Dispatch included with the book; Free Basics Mode on the app (no login). Copy never uses Sidera, “military-grade”, “unbreakable”, “quantum-proof”, “certified”, “Base Camp”, or “Apple coming soon”.

Slots are swappable, in this order of fill (`fillNativeSlot` + `PlacementDecision` from TV Playa’s backend):

1. Direct sponsor creative (IO / insertion order) — `fill: "direct"`
2. CTV / living-room ad network payload (when a partner is contracted) — `fill: "network"`
3. House ad fallback (always available, always on-brand) — `fill: "house"` or a null response
4. Empty (quiet hours / no-fill) — `fill: "empty"` hides the slot without a fake Sponsored frame

Creative requirements:

- Visible **Sponsored** label
- No autoplaying sound
- No disguised playback chrome (must not look like a streamer player)
- Click / OK routes through the affiliate router or a sponsor destination from config

When TV Playa Pro / Family Pass is active, the ad engine returns **no creatives**. The layout collapses; it does not leave empty “Sponsored” frames.

## Passive inbound Commercial Dual-Licensing

Apache 2.0 plus the NOIC Survival LLC attribution addendum (see `LICENSE` and `NOTICE`) covers open-source use.

Hospitality, OEM, and hardware buyers who want a **commercial dual license** — white-label, no-attribution, preinstall, or hotel / multifamily fleet terms — buy that license from NOIC Survival LLC. This is a **passive inbound** motion:

- The public repo, attribution, and product quality attract integrators.
- Day-to-day engineering does **not** outbound-sell these deals.
- Pricing, exclusivity, and contract language escalate to the owner.

Typical inbound shapes (not an offer, a taxonomy):

- Hospitality / MDU: preinstall + household PIN + branded house ads
- TV OEM / ODMs: adapter funding for a new platform in exchange for a commercial license
- System integrators: paid support + dual license on top of the public code

Open-source users still keep Apache 2.0 rights **if they honor the attribution addendum**. Dual-licensing is how buyers who cannot (or will not) attribute purchase a different grant.

## Autonomous operations boundary

TV Playa is designed so routine operation does not wait on a human. That is not a blank check.

### Automated (agents and the product may do this)

- Rotate house ads and fill empty slots from config
- Refresh catalog rails, hygiene copy, and assistant prompts
- Run tests, package Tizen builds, open routine maintenance PRs
- Hide ads the moment a Pro entitlement is on
- Log Nanny events locally; send Pro alerts once companions exist
- Report on fill rate, IAP sandbox status, and error budgets

### Escalated to the owner (do not automate)

| Decision | Why a human |
|---|---|
| List price, trial, Family Pass seat count | Directly changes household spend |
| Roadmap: which TV brand or companion ships next | Capital and support load |
| Signing a CTV network, demand partner, or exclusive sponsor | Legal + brand risk |
| Anything that could look like an overlay on someone else's ads or stream | Legal bright line |
| Dual-license / hospitality / OEM contracts | Binding commercial terms |
| Privacy policy, ToS, and kids-policy changes | Legal |
| Live IAP product IDs and tax / store setup | Store-account owner |

If an automated change would spend money, sign a partner, or alter the legal ad boundary, **stop and ask**. Create campaigns and IAP products paused. Never retry a paid creation blindly.

## Legal bright line (ads)

**Allowed:** first-party tiles, banners, and idle cards inside TV Playa, labeled Sponsored; affiliate links TV Playa opens itself; house ads for NOIC Survival LLC products.

**Forbidden:** injecting UI over Hulu/Netflix/Prime/broadcast ads; replacing bumper spots; HDMI/AC3 fingerprint-triggered overlays; “pause ads” on top of another app; undisclosed native inventory.

This bright line is also an engineering constraint. Platform adapters launch other apps and then **get out of the way**. When the user is in Netflix, TV Playa is not on screen, so it cannot advertise there.

## Metrics that matter

- Free → Pro conversion (demo toggle is QA only; production uses store IAP)
- Sponsored slot fill without hurting Continue Watching completion
- Affiliate click-through that starts on TV and finishes on phone
- Nanny alert precision (Pro): alerts sent vs. parent-dismissed as noise
- Inbound dual-license conversations (owner-owned)

Vanity metrics (raw assistant turns, raw ad impressions) are secondary to household trust. Parental controls that feel like a shakedown are a product failure even if they lift IAP.
