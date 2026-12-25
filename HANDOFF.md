# ECOTONE Production Vertical Slice — Sprint Handoff

All four sequential gated phases completed green with zero retry-cap blockers.

## 1. Completed Phases & Commit Hashes

| Phase | Commit | Scope Delivered |
| :--- | :--- | :--- |
| **Phase 1** | `4396f27` | Vite + React + TypeScript + Tailwind + Vitest + Playwright scaffold; locked `src/contracts.ts` (23 tiles, L1–L8 locks, PG-01..PG-12 grants, 9-node Research Tree, 6 Strings-Attached Contracts, `window.game` snapshot); pure v2 engine modules in `src/engine/` (`rng`, `hex`, `locks`, `mapGen`, `board`, `scoring`, `market`, `research`, `contractsEngine`, `ai`, `gameReducer`). |
| **Phase 2** | `12d5bf2` | Mobile-first portrait React UI (`max-width: 480px`, centered on desktop); 23 scalable SVG tile illustrations (`TileIcon.tsx`) with colorblind-safe rim patterns & top-vertex pips; Web Audio Foley hook (`SFX`/`Mute`); Welcome Goal Card (`Kids: ON/OFF`, Rival `Easy`/`Med`/`Hard`); 6-step Spotlight UI Tour; 3-lesson Interactive Tutorial; Tutor (`Help Me!`) + gold `TIP` ring + `Stage Tip`; Teammate Bot live ghost + `Pivot Bot`; move-score preview, floating `+VP` popups, Last-Turn breakdown, `You vs. Rival` diagnosis modal, `Scout` toggle, Field Guide, and Bronze/Silver/Gold Medal screen. |
| **Phase 3A** | `ca19498` | Daily Solo mode using deterministic `YYYY-MM-DD` seed (`generateMirroredMap('watershed', dailyDate)` + bag/grant/Automa seeding); `localStorage` persistence (`ecotone_daily_v1`) for completion status, best VP, and streak; 1-tap **Share Result** button copying a compact, spoiler-free score card to clipboard with toast confirmation. |
| **Phase 3B** | `1e91129` | Tier 3 **Basin (61-hex, `R=4`)** mode with pointer drag-to-pan, pinch/wheel zoom, and `+`/`−`/`Reset` controls; 9-node Parallel Team Lab **Research Tree** modal (`6 / 10 / 14 Cr`, 3-turn exclusivity, `+2/+3 Cr` open-license royalties, `TIE = 0` royalty, **max-1 Unique Landmark cap** per specific `RES-*` tile incl. same-turn teammate guard); **Strings-Attached Contracts** modal (`5–6t` deadlines, `+12..+18 VP` Pass / `−6..−8 VP` Fail + 2-turn Grant Freeze); Basin AI support for Research, Contracts, and Landmark cap; `+3 Cr` 3t→2t build-timer acceleration toggle. |

## 2. Verification Results

All tests executed on the final Phase 3B build (`tsc -b && vite build` passed in 1.27s; `dist/assets/index-fWP5YgCZ.js` 290.37 kB, gzip 88.06 kB):

- **Vitest (`npm run test:unit`)** — **3 files, 25/25 passed** (622ms):
  - `tests/unit/engine.test.ts` — 13/13 passed (50% isolation penalty, `2+` cluster bonus capped at 6, `floor(1.5 * min(H,B,T))` balance bonus, Spec 1.4 worked comparison, backdoor mitigation patch, exact Stewardship Overhead cap `5 Cr/turn` net, liquidation values, `COM-T2` yield, opposing Nature/Tech Market curves, L1–L8 matching, Turn-1 `L1` Lock generation across 20 Site + 20 Watershed seeds, Late-Cycle Bag Pruning, `+1` Final Ecological Cycle).
  - `tests/unit/daily.test.ts` — 4/4 passed (deterministic `YYYY-MM-DD` board/bag/grant generation, distinct dates, streak & best-score `localStorage` rules, spoiler-free share card formatting).
  - `tests/unit/basin.test.ts` — 8/8 passed (61-hex Basin map gen with 13 anchors & Turn-1 `L1` Lock across 20 seeds, Research prereqs incl. `R-T2` needing `R-T1 + R-B0`, Row-1 timer reduction, 3-turn exclusivity & royalties, same-turn `TIE` = 0 royalty, max-1 Unique Landmark cap incl. same-turn teammate guard, `RES-T2` Universal Bridge `+12` cap & `RES-B1` adjacent `HAZ-01` cancel, Contracts upfront/Pass/Fail/Grant Freeze, Basin AI).
- **Playwright (`npm run test:e2e`, `--workers=1`, system Chrome 158)** — **6/6 passed** (18.7s):
  - `tests/e2e/phase2-parity.spec.ts` (3/3 passed) — `390x844` & `1280x800` zero console errors & zero horizontal overflow, Kids Mode toggle, 6-step Spotlight Tour + 3-lesson Tutorial, SFX/Mute, Scout, Pivot Bot, Score Compare, Guide, full 8-turn Site + full 13-turn Watershed matches to Medal screen.
  - `tests/e2e/phase3a-daily.spec.ts` (1/1 passed) — Daily Solo deterministic launch, 13-turn completion, `localStorage` persistence across reload, Share Result clipboard copy & toast confirmation.
  - `tests/e2e/phase3b-basin.spec.ts` (2/2 passed) — `390x844` & `1280x800` Tier 3 Basin (61-hex) launch, zero overflow, zoom buttons & drag-to-pan viewport updates, Research Tree (`R-H0`) funding & completion, Contracts signing with upfront credits & HUD tracker countdown, zero console errors.

## 3. Polish Items & Hour 2 Next Steps (Out of Scope for This Sprint)

- **Online 2v2 Multiplayer Backend:** Layer lightweight move-intent syncing (`hexKey`, `tid`, `buy`/`sell`, `researchNode`, `contractId`) over Firebase or Supabase Realtime using the shared deterministic `seed` from `generateMirroredMap`, plus 4-letter private room codes, 100ms live teammate ghost cursors, and disconnect AI autopilot.
- **Visual & Tactile Polish:** Upgrade flat SVG silhouettes to commercial illustrated tile art & biome palette packs (*Tropical Mangrove Delta*, *Post-Industrial Riverbend*, *Arid Aquifer Basin*), add drag-and-drop spring physics, lock-beam particle effects, subtle ambient biome audio, and native mobile haptics.
- **UX & Accessibility Extras:** Add asymmetric AI Partner personality presets (Steward 70% Nature vs. Engineer 70% Tech), post-match turn-by-turn replay timeline, persistent onboarding-complete flag across sessions, localization (e.g., Bahasa Melayu), and keyboard/ARIA hex-grid navigation.
- **Accounts & Distribution:** User auth/cloud saves, global Daily Solo leaderboard backend, and native iOS/Android store packaging.
- **Minor Note:** Phase 1 added an inline SVG favicon in `index.html` to eliminate `/favicon.ico` 404 console errors during E2E checks; `npm audit` noted 6 upstream dev-dependency advisories (not modified during sprint).
