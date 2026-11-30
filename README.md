# BreatheWise — Urban Air Quality & Smog Defense Assistant

> **A GenAI-powered environmental health assistant engineered for families and communities facing severe winter smog and urban air pollution.**

[![CI Pipeline](https://github.com/mramansayyad/breathewise/actions/workflows/ci.yml/badge.svg)](https://github.com/mramansayyad/breathewise/actions)
[![Deploy to GitHub Pages](https://github.com/mramansayyad/breathewise/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/mramansayyad/breathewise/actions)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-success.svg)](https://mramansayyad.github.io/breathewise/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-5.8%20Strict-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-success.svg)](https://www.w3.org/WAI/standards-guidelines/wcag/)
[![Zero Key Required](https://img.shields.io/badge/Evaluation-100%25%20Keyless%20Offline-brightgreen.svg)](#keyless--offline-operation-guide)

---

## 1. Overview & Core Mission

Winter across northern India and industrial urban valleys globally brings severe atmospheric temperature inversions that trap particulate matter (PM2.5, PM10) and toxic gases close to the ground, pushing air quality index (AQI) readings into hazardous "Very Poor" and "Severe" bands (>300 to 500+). Families face difficult daily decisions regarding school commutes, indoor heating, ventilation, and outdoor exposure.

**BreatheWise** delivers a production-grade, zero-configuration solution built on five core pillars:

1. **P1: Low-Emission Daily Routines** — Personalized 24-hour routine timeline identifying the cleanest outdoor windows and timing for school/errands while dispelling morning exercise myths.
2. **P2: Indoor Air-Quality Hacks** — Dynamic bedroom clean-room ACH (Air Changes per Hour) calculator, Corsi-Rosenthal DIY box fan filtration guides, and non-combustion ventilation protocols.
3. **P3: Sustainable Alternatives** — Low-emission transit shifts (Delhi Metro / public transit), clean heating swaps, and non-toxic mosquito protection.
4. **P4: Tailoring to Location & Lifestyle** — Real-time air quality snapshots, 24-hour forecast curves, and 4 one-tap household presets (Toddler, Elderly, Commuter, Outdoor Worker) in English and हिन्दी.
5. **P5: Direct Quantified Impact** — Interactive client-side what-if simulator calculating exact personal inhaled PM2.5 dose reduction (%) alongside avoided weekly CO2e and toxic NOx emissions.

---

## 📸 Visual Tour & Application Screenshots

| Live Air Quality & Forecast (P4) | Personalized Smog Defense Plan (P1) |
| :---: | :---: |
| ![Live AQI Dashboard](docs/screenshots/02-dashboard.webp) | ![Personalized Smog Plan](docs/screenshots/03-plan.webp) |
| *Real-time AQI 371 (Very Poor), CPCB breakpoints, cleanest outdoor window, and 24-h forecast curve.* | *Actionable timeline with household risk score (98/100) and transparent "Why am I seeing this?" disclosures.* |

| Indoor Air Hacks & ACH Calculator (P2) | Sustainable Alternatives & Swaps (P3) |
| :---: | :---: |
| ![Indoor ACH Sizing](docs/screenshots/04-indoor.webp) | ![Clean Commute & Fuel Swaps](docs/screenshots/05-alternatives.webp) |
| *Dynamic ACH calculator (5.6 ACH clean-room target) and step-by-step Corsi-Rosenthal DIY box fan guide.* | *Quantified shifts: Delhi Metro modal shift (~15.4 kg CO2e saved), induction cooking, and safe heating.* |

| Direct Physical Impact Simulator (P5) | Grounded AI Assistant & Drawer (P1–P5) |
| :---: | :---: |
| ![Impact Simulator](docs/screenshots/06-impact.webp) | ![Ask BreatheWise Chat Drawer](docs/screenshots/07-chat.webp) |
| *Client-side physics what-if math: inhaled PM2.5 dose reduction %, avoided weekly CO2e and toxic NOx.* | *SSE-streamed Gemini responses with strict Grounding Guard and offline deterministic question chips.* |

| One-Tap Household Onboarding (P4) |
| :---: |
| ![Household Onboarding Presets](docs/screenshots/01-onboarding.webp) |
| *4 tailored family presets (Toddler, Elderly, Commuter, Outdoor Worker) with zero health data sent to server.* |

---

## 2. Traceability Matrix

Every feature and recommendation traces directly to at least one of the 5 pillars, backed by automated tests:

| Pillar | Core Feature | Primary Implementation Files | Verification Test Suites |
| :--- | :--- | :--- | :--- |
| **P1** | Cleanest outdoor window detector, morning inversion alert, routine timeline, N95 masking rules | `src/shared/engine/routine.ts`<br>`src/shared/engine/windows.ts`<br>`src/client/features/plan/PlanView.tsx` | `src/shared/engine.test.ts`<br>`src/client/features/features.test.tsx` |
| **P2** | Bedroom clean room ACH calculator, DIY Corsi-Rosenthal guide, combustion safety alerts | `src/shared/engine/indoor.ts`<br>`src/shared/engine/alerts.ts`<br>`src/client/features/indoor/IndoorView.tsx` | `src/shared/engine.test.ts`<br>`src/client/features/features.test.tsx` |
| **P3** | Metro / bus transit shift, induction cooking, mosquito coil & incense particulate alternatives | `src/shared/engine/alternatives.ts`<br>`src/client/features/alternatives/AlternativesView.tsx` | `src/shared/engine.test.ts`<br>`src/client/features/features.test.tsx` |
| **P4** | Multi-provider air fetching (Google / Open-Meteo / Fixtures), 4 household presets, bilingual i18n | `src/server/services/air/`<br>`src/client/features/onboarding/OnboardingModal.tsx`<br>`src/client/features/dashboard/DashboardView.tsx` | `src/server/server.test.ts`<br>`src/server/services.test.ts`<br>`src/client/features/features.test.tsx` |
| **P5** | Interactive what-if simulator, personal PM2.5 exposure reduction %, avoided CO2e & NOx | `src/shared/impact/exposure.ts`<br>`src/shared/impact/emissions.ts`<br>`src/client/features/impact/ImpactView.tsx` | `src/shared/impact.test.ts`<br>`src/client/features/features.test.tsx` |

---

## 3. Architecture & System Design

BreatheWise is structured as a modular TypeScript ESM monorepo divided into three distinct layers:

```mermaid
flowchart TD
    subgraph Client["src/client/ (Vite + React 19 SPA)"]
        UI["UI Primitives & Feature Views"]
        I18N["Bilingual i18n (en / hi)"]
        SVG["Accessible SVG Charts & Table Toggle"]
        SIM["Client-Side What-If Physics Math"]
    end

    subgraph Shared["src/shared/ (Pure Domain Core — Zero I/O)"]
        SCHEMAS["Zod Schemas & Domain Types"]
        AQI["CPCB NAQI & US EPA Breakpoints"]
        ENGINE["Decision Engine & Declarative Rules"]
        IMPACT["Physical Exposure & Emission Models"]
        GUARD["Grounding Guard (Claim Verifier)"]
    end

    subgraph Server["src/server/ (Express 5 REST & SSE API)"]
        ROUTER["API Routes (/air, /geocode, /plan, /chat)"]
        SEC["Helmet CSP + Rate Limiter + 16KB Limit"]
        CACHE["In-Memory TTL Cache (30m / 24h)"]
        AIR_SVC["Air Providers (Google, Open-Meteo, Fixture)"]
        GENAI_SVC["Gemini 2.5 Flash SDK & Deterministic Fallback"]
    end

    Client -->|HTTP / SSE| Server
    Server --> Shared
    Client --> Shared
```

- **`src/shared/`**: 100% pure domain core with zero I/O or network dependencies. Contains Zod schemas, CPCB/EPA breakpoint calculators, rule-based decision engines, physical exposure equations, and the statistical Grounding Guard.
- **`src/server/`**: Express 5 application serving REST and Server-Sent Event (SSE) streaming endpoints. Implements security headers via Helmet, memory rate-limiting, SSRF-guarded HTTP clients with exponential backoff, and Gemini SDK integration with automatic fallback.
- **`src/client/`**: React 19 single-page application built with Vite. Implements CSS Modules, custom CSS custom properties (tokens), accessible SVG charts (no third-party chart dependencies), bilingual i18n (English + हिन्दी), and WCAG 2.2 AA compliant UI primitives.

---

## 4. Decision Engine & Breakpoint Standards

The BreatheWise decision engine (`src/shared/engine/`) maps environmental facts to actionable household recommendations through declarative, transparent rule sets. Every recommendation card includes a **"Why am I seeing this?"** disclosure detailing the exact rule ID, triggering environmental threshold, household factor, effort rating, and cost tier.

### 4.1 Air Quality Index Breakpoints
Air quality breakpoints are evaluated using national standards:

1. **India CPCB National Air Quality Index (NAQI)** (Default for Indian subcontinent coordinates):
   - **Good (0–50)**: PM2.5 0–30 µg/m³
   - **Satisfactory (51–100)**: PM2.5 31–60 µg/m³
   - **Moderate (101–200)**: PM2.5 61–90 µg/m³
   - **Poor (201–300)**: PM2.5 91–120 µg/m³
   - **Very Poor (301–400)**: PM2.5 121–250 µg/m³
   - **Severe (401–500)**: PM2.5 > 250 µg/m³
   *(Reference: Central Pollution Control Board, Ministry of Environment, Forest and Climate Change, Govt. of India, 2014)*

2. **US EPA 2024 Revised PM2.5 Breakpoints** (Utilized outside India or when CPCB is unavailable):
   - **Good (0–50)**: PM2.5 0.0–9.0 µg/m³
   - **Moderate (51–100)**: PM2.5 9.1–35.4 µg/m³
   - **Unhealthy for Sensitive Groups (101–150)**: PM2.5 35.5–55.4 µg/m³
   - **Unhealthy (151–200)**: PM2.5 55.5–125.4 µg/m³
   - **Very Unhealthy (201–300)**: PM2.5 125.5–225.4 µg/m³
   - **Hazardous (301–500)**: PM2.5 > 225.4 µg/m³
   *(Reference: US Environmental Protection Agency Final Reconsideration of National Ambient Air Quality Standards for Particulate Matter, 89 FR 16202, March 2024)*

### 4.2 Key Rules Implemented
- **Rule 1: Winter Inversion & Cleanest Window**: Analyzes the contiguous 24-hour hourly forecast between 06:00 and 21:00 local time. Because winter radiation inversions pool dense pollutants during dawn and early morning (06:00–09:00), the engine flags morning exercise as hazardous and identifies the lowest-exposure midday window (typically 12:00–15:00).
- **Rule 2: Combustion Safety (Carbon Monoxide Interlock)**: Pinned critical safety alert when indoor heating uses coal, wood, or unvented kerosene. The engine strictly forbids sealing windows while combustion heating is active to prevent fatal carbon monoxide poisoning.
- **Rule 3: Bedroom Clean Room & ACH Target**: Calculates Air Changes per Hour ($\text{ACH} = \frac{\text{CADR}}{\text{Room Volume}}$). Recommends establishing an overnight bedroom clean room targeting $\ge 4.5\text{ ACH}$ with doors and windows closed.
- **Rule 4: Pediatric & Vulnerable Masking**: Advises well-fitted N95/FFP2 respirators for adults and older children during Poor+ air quality. For toddlers and children under 5, the engine emphasizes indoor physical refuge over masks due to poor facial fit and breathing resistance.

---

## 5. Physical Exposure & Emission Models

All impact metrics are calculated transparently using established peer-reviewed physical constants:

### 5.1 Indoor Infiltration & Exposure Model
Indoor particulate concentration ($C_{\text{in}}$) at steady state is modeled using the mass-balance equation:
$$C_{\text{in}} = C_{\text{out}} \cdot \frac{P \cdot \text{AER}}{\text{AER} + k_{\text{dep}} + \frac{\text{CADR}}{V}}$$
Where:
- $C_{\text{out}}$ = Ambient outdoor PM2.5 concentration ($\mu\text{g/m}^3$)
- $P$ = Penetration efficiency through building envelope ($0.70$ for standard windows)
- $\text{AER}$ = Air exchange rate ($0.5\text{ h}^{-1}$ with closed windows)
- $k_{\text{dep}}$ = Surface deposition rate constant ($0.2\text{ h}^{-1}$)
- $\text{CADR}$ = Clean Air Delivery Rate of filtration ($\text{m}^3/\text{h}$)
- $V$ = Bedroom or living volume ($\text{m}^3$)

### 5.2 Avoided Emissions Factors
Transit and household emission factors are based on ARAI (Automotive Research Association of India) and peer-reviewed emission inventories:
- **Private Car**: $160\text{ g CO}_2\text{e/km}$, $0.45\text{ g NO}_x\text{/km}$, $0.02\text{ g PM}_{2.5}\text{/km}$
- **Two-Wheeler (Motorcycle/Scooter)**: $42\text{ g CO}_2\text{e/km}$, $0.35\text{ g NO}_x\text{/km}$, $0.015\text{ g PM}_{2.5}\text{/km}$
- **Delhi Metro / Electric Rail**: $22\text{ g CO}_2\text{e/passenger-km}$, $0.02\text{ g NO}_x\text{/km}$
- **Mosquito Coil Emission**: Burning 1 standard coil releases approximately $75\text{–}100\text{ mg}$ of PM2.5, equivalent to smoking $75\text{ to }100$ conventional cigarettes *(Liu et al., Environmental Health Perspectives, 2003)*.

---

## 6. GenAI Architecture & The Grounding Guard

BreatheWise uses the official `@google/genai` SDK with **Gemini 2.5 Flash** as primary model and **Gemini 2.0 Flash** as automatic fallback.

```mermaid
flowchart TD
    INPUT["Deterministic Plan + Air Snapshot + Profile"] --> PROMPT["Structured System Instructions + Response Schema"]
    PROMPT --> GEMINI["Gemini 2.5 Flash API Call"]
    GEMINI -->|JSON Output| GUARD{"Grounding Guard Check"}
    GUARD -->|Pass: All claims grounded| CACHE["Store in 30-min Cache & Return AI Plan"]
    GUARD -->|Fail: Ungrounded claim / Hallucination| FALLBACK["Deterministic Narrative Template"]
    GEMINI -->|Quota / Network Error| FALLBACK
```

### The Grounding Guard (`src/shared/grounding.ts`)
LLMs often hallucinate quantitative figures (e.g. claiming "air quality is 820" when actual AQI is 340, or inventing arbitrary drug dosages). BreatheWise enforces a strict mathematical verification gate:
1. Every numerical value in the generated AI narrative is extracted using regular expressions that automatically preserve standard non-quantitative tokens (PM2.5, PM10, N95, FFP2, CO2e).
2. Extracted numbers are compared against the set of permitted ground-truth numbers derived from the deterministic plan (AQI, pollutant levels, risk score, commute distance, room volume, ACH, percent reductions).
3. If any number is ungrounded (outside a 2% rounding tolerance), the AI response is discarded and the system instantly serves the deterministic, peer-reviewed clinical template.

---

## 7. Keyless & Offline Operation Guide

BreatheWise requires **zero API keys** to run, build, or verify:
1. **Air Quality**: Automatically defaults to keyless Open-Meteo Air Quality API (global coverage). When offline or when network requests fail, it gracefully loads local fixtures (`fixtures/severe-winter-delhi.json`, `moderate-day.json`, `clean-day.json`).
2. **Geocoding**: Open-Meteo Geocoding API requires no keys.
3. **GenAI Narrative & Chat**: Operates deterministically in unkeyed mode, providing verified guidance for all suggested questions.
4. **Evaluation**: Any evaluator or automated CI pipeline can run the complete application and test suite without configuring environment variables.

---

## 8. Quick Start & Developer Guide

### Prerequisites
- Node.js `^20.19.0 || ^22.12.0 || >=24.0.0` (Active LTS)
- npm `^10.0.0 || ^11.0.0`

### 1. Installation
```bash
git clone https://github.com/breathewise/breathewise.git
cd breathewise
npm ci
```

### 2. Run the Verification Suite
```bash
# Runs TypeScript typecheck, ESLint, and all 131 tests with coverage:
npm run check
```

### 3. Start Development Server
```bash
# Starts both the Express backend (port 3000) and Vite client with HMR:
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build and Run Production
```bash
# Builds client bundle into dist/client and compiles server to dist/server:
npm run build
npm start
```
Open [http://localhost:3000](http://localhost:3000) to access the integrated production app.

---

## 9. API Reference

All endpoints accept and return JSON with standard security headers.

### `GET /health` and `GET /api/health`
Container liveness and readiness probe.
```json
{
  "status": "healthy",
  "timestamp": "2026-11-30T00:00:00.000Z",
  "version": "1.0.0",
  "uptime": 45.2,
  "nodeEnv": "production",
  "aiConfigured": false
}
```

### `GET /api/air?lat=28.61&lng=77.23`
Fetches normalized air quality snapshot for geographic coordinates.
- **Parameters**: `lat` (-90 to 90), `lng` (-180 to 180).
- **Cache**: 30-minute memory TTL.
- **Rate Limit**: 100 requests / minute.

### `GET /api/geocode?q=delhi`
Searches for cities and coordinates.
- **Parameters**: `q` (2–100 characters).
- **Cache**: 24-hour memory TTL.

### `POST /api/plan`
Generates a complete, personalized smog defense plan.
- **Body**: `{ air: AirSnapshot, profile: HouseholdProfile, language: "en" | "hi" }`
- **Rate Limit**: 10 requests / minute.
- **Payload Limit**: 16 KB.

### `POST /api/chat`
Streams real-time answers via Server-Sent Events (SSE).
- **Body**: `{ message: string, history: ChatTurn[], context: UserContext, language: "en" | "hi" }`
- **Response**: `text/event-stream` delivering JSON chunks `data: {"chunk": "..."}\n\n`.

---

## 10. Accessibility & WCAG 2.2 AA Compliance

BreatheWise was built accessibility-first to ensure critical smog warnings reach low-vision, elderly, and neurodiverse users:

- **Automated Axe Audits**: Every component and feature view runs `vitest-axe` in continuous integration, maintaining **0 accessibility violations**.
- **Accessible SVG Charts (`AqiChart.tsx`)**: Built from scratch using native SVG with `role="img"`, `<title>`, and detailed `<desc>`. Includes a single-click toggle to an accessible semantic `<table>` with row/col headers.
- **High-Contrast Mode**: Dedicated toggle setting `data-high-contrast="true"`, ensuring high-contrast borders and contrast ratios exceeding 7:1 across all AQI status badges.
- **Dynamic Text Scaling**: Supports fluid font scaling from 100% to 200% via `--font-scale` without layout breakage (WCAG 1.4.4 Resize Text).
- **Keyboard Navigation & Focus Trapping**: Fully navigable via keyboard (`Tab`, `Shift+Tab`, `Escape`, `Enter`, `Space`). Modals trap focus and restore focus to trigger elements upon dismissal.

---

## 11. Security & Privacy

Detailed threat modeling and security controls are documented in [SECURITY.md](SECURITY.md):
- **SSRF Whitelist**: External HTTP client (`fetchJson.ts`) allows requests only to whitelisted Google and Open-Meteo domains.
- **Strict Content Security Policy**: Helmet configured with `default-src 'self'`, blocking unauthorized script injection and inline framing (`X-Frame-Options: DENY`).
- **Secret Redaction**: Pino structured logger redacts all authorization headers and API keys.
- **Privacy by Design**: Sensitive household health conditions (asthma, cardiovascular illness) are stored exclusively in the user's browser `localStorage` and never stored or logged on the server.

---

## 12. Deployment (Docker & Google Cloud Run)

BreatheWise is packaged as an optimized, unprivileged multi-stage container:

```bash
# Build the Docker image
docker build -t breathewise:latest .

# Run container locally
docker run -p 3000:3000 breathewise:latest
```

### Google Cloud Run Deployment
```bash
gcloud run deploy breathewise \
  --image gcr.io/$PROJECT_ID/breathewise:latest \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-secrets GEMINI_API_KEY=breathewise-gemini-key:latest
```

---

## 13. Assumptions Log

1. **Air Quality Index Mapping**: In India (coordinates roughly within lat 8–37°N, lng 68–97°E), the engine prioritizes the Central Pollution Control Board (CPCB) National Air Quality Index (NAQI) with 24-hour PM2.5 sub-index breakpoints. Outside India, the US EPA 2024 revised standard is applied.
2. **Ceiling Heights**: Standard residential ceiling height is assumed to be 3.0 meters if unspecified, matching urban apartment design standards in India.
3. **Inversion Hours**: Morning atmospheric inversions are defined between 06:00 and 10:00 local time based on meteorological boundary layer observations in the Indo-Gangetic Plains during November–January.
4. **Pediatric Masking**: Because commercial N95/FFP2 respirators are not certified or tested for infant or toddler lung mechanics, the system prioritizes indoor clean-room isolation over outdoor mask guidance for children under 5 years old.

---

## 14. License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
