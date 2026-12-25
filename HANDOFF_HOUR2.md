# HANDOFF — Hour 2 Visual Overhaul (Phases 1 & 3 DONE; Phase 2 Art Pack & Phase 4 Pending Quota)

## Status
- **Phase 1 DONE & committed:** `ab567c4` (`Hour 2 Phase 1: botanical theme, hex-masked WebP renderer, and verified 3-tile style test`).
- **Phase 2 (Partial — Branch B) DONE & committed:** `e247d73` (`Hour 2 Phase 2 (partial): restyle modals/banners, optimize 12 tiles + soil, cluster glow`). `13/31` `.webp` assets live (`100.8 KB`).
- **Phase 3 DONE (current commit):** Tactile motion keyframes (`matureBloom`, `lockLatchRipple`, `riverShimmer`, `tipRingPulse`, `prefers-reduced-motion`), maturation/lock ripple triggers, foundation circular countdown ring, tighter Partner Ghost label pill, `data-legal` / pan-drag guard verification, and full Tier 3 Primary School Mode (`Kids: ON`) plain-English copy audit across `ResearchModal`, `ContractsModal`, `HudPanel`, `MarketRibbon`, `HandTray`, and `App` toasts.
- **Phase 2 Remaining Art Pack BLOCKER:** `gemini-nano-banana-3` quota cooling down (`retry after 4h14m30s` at `2026-12-24T20:06:12-08:00`, estimated reset ~`2026-12-25T00:21:00-08:00` / `16:21 MYT`). User approved proceeding with Phase 3 while keeping SVG fallbacks for the 11 remaining tiles.
- **Phase 4:** Pending completion of the 18 remaining `.webp` assets and full 4-scene mobile/desktop QA screenshot review.

## What Completed in Phase 3
1. **Tactile Motion & Reduced Motion (`src/index.css`):**
   - `matureBloom` (`320ms cubic-bezier(0.34, 1.56, 0.64, 1)` clearing sepia blueprint filter into full color with `0.92 -> 1.06 -> 1` spring).
   - `lockLatchRipple` (`450ms ease-out`, outer `#2E9E5B` + inner `#E5A93C` rings with 70ms offset).
   - `riverShimmer` (`6s ease-in-out infinite` translucent light sheen across `TER-01`/`TER-02`).
   - `tipRingPulse` (`1.6s` pulsing Tutor `TIP` hex outline).
   - `@media (prefers-reduced-motion: reduce)` disables all motion/transition classes above.
2. **Maturation Bloom & Lock Ripple Triggers (`src/App.tsx`, `src/components/HexBoard.tsx`):**
   - `justMaturedKeys` (400ms) and `lockRippleKeys` (540ms) computed from `events.maturedKeys` without modifying `src/engine/*` or `src/contracts.ts`, cleared on mode changes and tutorial start.
   - Clipped `riverShimmerGrad` sheen on `TER-01` and `TER-02` (`data-overlay="river-shimmer"`).
   - SVG fallback `<TileArt>` now receives `.foundation-art` blueprint styling too.
   - Foundation countdown badge upgraded with circular SVG progress ring (`data-overlay="foundation-ring"`).
   - Partner Ghost pill tightened (`BOT:<short>` / `BUDDY:<short>`, `0.165 * hexSize`) to stay cleanly inside the dashed blue hex rim at `390×844`.
   - `data-legal="true"` added to legal hexes for deterministic Playwright drag-guard testing.
3. **Tier 3 Primary School Mode (`Kids: ON`) Audit (`src/utils/labels.ts`, `ResearchModal.tsx`, `ContractsModal.tsx`, `HudPanel.tsx`, `MarketRibbon.tsx`, `HandTray.tsx`, `App.tsx`):**
   - Added Kids translators for all 3 research tracks, all 9 research nodes (names, effects, prereqs, lock reasons), and all 6 contracts (names, descriptions, progress strings).
   - Simplified `ResearchModal` (`Team Science Lab`, `Water Lab`/`Nature Lab`/`Clean Tech Lab`, `Learn (−N Coins)`, `PICKED`, `FIRST TEAM!`, `TIED (Free)`, `Other Team Only`), `ContractsModal` (`Bonus Missions`, `ACTIVE MISSION`, `Take Mission (+N Coins)`, `Win`/`Miss` `Pts`, `Past Missions`), `HudPanel` active contract label/tooltips, `MarketRibbon` Lab Drawer (`Lab Lock`, `Wait Nt`, no `+R`), `HandTray` `#btnAccelerate`, and `App` research/contract toasts.
4. **Gate 3 Playwright Spec (`tests/e2e/hour2-phase3.spec.ts`):**
   - Basin `390×844` pan-drag guard: dragging `> 8px` starting on a legal hex pans (`panX !== 0`) with `staged === null`; resetting and tapping stages cleanly.
   - Confirms `river-shimmer` overlays render, `prefers-reduced-motion: reduce` sets `animationName === 'none'`, and committing a tile renders `foundation-ring`.
   - Audits `Kids: ON` copy inside `#researchModal` and `#contractsModal`, signs a mission, verifies `#activeContractCard` and `#btnOpenContracts`, and asserts zero console/page errors.

## Asset Inventory (13 / 31 Live in `public/assets/`, 100.8 KB / 1.2 MB Budget)
Committed in `ab567c4` and `e247d73` (all WebP Q=82):
- **Tiles (12 / 23):** `TER-01`, `TER-02`, `TER-03`, `HAZ-01`, `HAZ-02`, `COM-H1`, `COM-H2`, `COM-B1`, `COM-T1`, `COM-T2`, `SCA-H2`, `SCA-B1`.
- **Terrain (1 / 4):** `soil`.

## 18 Remaining Assets to Generate (Once Quota Resets)
Generate in small batches of 3–4 calls using the **verbatim Global Style Suffix** from `ART_DIRECTION.md` for all tiles, and save raw files to `scripts/raw_assets/`:
- **11 Tiles** (`scripts/raw_assets/tiles/<ID>.jpg`, 1:1):
  `COM-B2`, `SCA-H1`, `SCA-B2`, `SCA-T1`, `SCA-T2`, `RES-H1`, `RES-H2`, `RES-B1`, `RES-B2`, `RES-T1`, `RES-T2`
- **3 Terrain Textures** (`scripts/raw_assets/terrain/<type>.jpg`, 1:1, seamless low-contrast wash):
  `river`, `blight`, `meadow`
- **1 Welcome Hero Banner** (`scripts/raw_assets/ui/welcome-hero.jpg`, 16:9):
  `welcome-hero`
- **3 Eco-Steward Medallions** (`scripts/raw_assets/ui/<name>.jpg`, 1:1):
  `medal-bronze`, `medal-silver`, `medal-gold`

## Verification Results (Current Working Tree)
- **Rules Guardrail:** `git diff --name-only src/contracts.ts src/engine/` is empty.
- **Vitest (`npm run test:unit`):** `3 passed (3)` files, `25 passed (25)` tests (`engine.test.ts` 13, `basin.test.ts` 8, `daily.test.ts` 4).
- **Production build (`npm run build`):** `tsc -b && vite build` passed (`index-CEC4y8sj.css 27.02 kB`, `index-B10vx3i9.js 303.80 kB`).
- **Playwright (`npm run test:e2e -- --workers=1`):** `7 passed (7)` in `14.6s` (zero console errors).

## Resume Steps (Once Image Quota Resets)
1. Probe `generate_image` once (`COM-B2`), then generate the remaining 17 assets in batches of 3–4 into `scripts/raw_assets/{tiles,terrain,ui}/`.
2. Run `python3 scripts/optimize_assets.py --expect-all` (verify 31 files, all budgets met, total `< 1.2 MB`).
3. Enable all 23 tile IDs, all 4 terrain types, `HAS_HERO_ASSET = true`, and `HAS_MEDAL_ASSETS = true` in `src/utils/assetRegistry.ts`.
4. Add `tests/e2e/hour2-assets.spec.ts` (all 31 `.webp` assets HTTP 200 & `naturalWidth > 0`, zero 404s/console errors), run `npm run test:unit && npm run build && npm run test:e2e -- --workers=1`, and commit Phase 2.
5. Run **Phase 4**: capture and inspect all 4 scenes at `390×844` and `1280×800` against the 5-Expert Visual QA Rubric (including verifying the tightened `BOT:<short>` ghost pill and Tier 3 Kids modal screenshots), write final `HANDOFF_HOUR2.md`, and commit.
