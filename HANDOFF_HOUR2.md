# HANDOFF — Hour 2 Visual Overhaul (PAUSED at Phase 2, Branch B Green Checkpoint)

## Status
- **Phase 1 DONE & committed:** `ab567c4` (`Hour 2 Phase 1: botanical theme, hex-masked WebP renderer, and verified 3-tile style test`).
- **Phase 2 (Partial — Branch B) DONE:** Remaining UI modals/banners restyled to the warm botanical field-journal palette, terrain/cluster-glow/hazard-halo board layers wired, all 12 generated tiles + `soil` optimized to WebP (`13/31` live in `public/assets/`), all tests green.
- **Phase 2 BLOCKER (Quota Still Cooling Down):** Single probe call to `generate_image` for `COM-B2` failed with:
  `GenerateContent failed: generic::resource_exhausted: llm call failed within quota check: generic::resource_exhausted: Quota exceeded for model gemini-nano-banana-3: retry after 4h14m30.88450712s`
  (probed at `2026-12-24T20:06:12-08:00`, so earliest estimated retry is ~`2026-12-25T00:21:00-08:00`).
  No bypass attempted and no extra `generate_image` calls issued.
- **Phase 3 & Phase 4:** NOT started (strictly gated on completing all 31 `.webp` assets in Phase 2).

## What Completed in Branch B
1. **Full warm botanical field-journal restyling across all remaining components** (all element IDs, `data-*` attributes, and asserted text strings preserved):
   - `TopBar.tsx`, `WelcomeModal.tsx` (with guarded `HAS_HERO_ASSET` banner hook), `EndMatchModal.tsx` (with guarded `HAS_MEDAL_ASSETS` 72x72 medallion hook), `ResearchModal.tsx`, `ContractsModal.tsx`, `ScoreCompareModal.tsx`, `FieldGuideModal.tsx`, `CoachBanner.tsx`, `TutorialBanner.tsx`, `TutorBanner.tsx`, `SpotlightTour.tsx`, and `#toast` in `App.tsx`.
2. **Board Layer 1 & Layer 2 polish in `HexBoard.tsx`** (zero edits to `src/contracts.ts` or `src/engine/*`):
   - Empty hexes adjacent to matured player tiles render restored `#DCE8D0` meadow wash (and will automatically switch to `terrain/meadow.webp` once generated).
   - `TER-01`/`TER-02` and `HAZ-02` hook `terrain/river.webp` and `terrain/blight.webp` behind tile art once generated.
   - Adjacent matured same-pillar (or universal-bridge) player tiles display soft connecting edge glow lines (`data-cluster-edge`).
   - Unbuffered `HAZ-01` (matching `countUnbufferedHazards`) and `HAZ-02` render an outer dashed `#B45309` caution halo (`data-overlay="hazard-halo"`).
   - `handlePointerDown` resets `suppressClickRef.current = false` on fresh single-pointer press.
   - Runtime `onError` fallback added on terrain textures as well as tile WebPs.
3. **Asset optimization (`scripts/optimize_assets.py`):**
   - Processed **13 / 31** `.webp` assets into `public/assets/` at WebP quality `82`, **100.8 KB total** (`136K` on disk; budget `1228.8 KB` / `1.2 MB`).
   - All 13 registered in `src/utils/assetRegistry.ts` (`HAS_HERO_ASSET = false`, `HAS_MEDAL_ASSETS = false`).
4. **Screenshot helper (`scripts/shot.mjs`):**
   - Updated to scroll to `(0, 0)` before capture, verify HTTP 200 on all 13 live `.webp` URLs, and fail on console or HTTP >= 400 errors.

## Asset Inventory (13 / 31 Live in `public/assets/`, 100.8 KB)

| Asset | Dim | Size | Budget | Q |
| :--- | :--- | ---: | ---: | ---: |
| `tiles/TER-01.webp` | 256×256 | 8.7 KB | 25 KB | 82 |
| `tiles/TER-02.webp` | 256×256 | 8.5 KB | 25 KB | 82 |
| `tiles/TER-03.webp` | 256×256 | 10.8 KB | 25 KB | 82 |
| `tiles/HAZ-01.webp` | 256×256 | 6.6 KB | 25 KB | 82 |
| `tiles/HAZ-02.webp` | 256×256 | 7.3 KB | 25 KB | 82 |
| `tiles/COM-H1.webp` | 256×256 | 8.6 KB | 25 KB | 82 |
| `tiles/COM-H2.webp` | 256×256 | 7.7 KB | 25 KB | 82 |
| `tiles/COM-B1.webp` | 256×256 | 7.0 KB | 25 KB | 82 |
| `tiles/COM-T1.webp` | 256×256 | 8.2 KB | 25 KB | 82 |
| `tiles/COM-T2.webp` | 256×256 | 7.6 KB | 25 KB | 82 |
| `tiles/SCA-H2.webp` | 256×256 | 8.0 KB | 25 KB | 82 |
| `tiles/SCA-B1.webp` | 256×256 | 10.8 KB | 25 KB | 82 |
| `terrain/soil.webp` | 256×256 | 1.1 KB | 20 KB | 82 |

## 18 Remaining Assets to Generate (After Quota Resets)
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
- **Vitest (`npm run test:unit`):** `3 passed (3)` files, `25 passed (25)` tests (`daily.test.ts` 4, `basin.test.ts` 8, `engine.test.ts` 13).
- **Production build (`npm run build`):** `tsc -b && vite build` passed (`index-CeNdn2y9.css 25.80 kB`, `index-ldiii39L.js 297.22 kB`).
- **Playwright (`npm run test:e2e -- --workers=1`):** `6 passed (6)` in 14.4s (zero console errors).
- **Screenshot & Live Asset Check:** `screenshots/phase2-partial-board.png` captured at `390×844` (Turn 6/13 Watershed): all 13/13 `.webp` URLs returned HTTP 200, `clusterEdges: 4`, `hazardHalos: 0` (both factories buffered), zero console/HTTP errors, TopBar unclipped.
- **Minor visual note for Phase 4:** On `390×844`, the `BOT · Sensors` ghost label pill slightly extends past the blue dashed hex rim — tighten label font/padding slightly during Phase 4 QA.

## Resume Steps (Once Quota Resets)
1. Probe `generate_image` once (`COM-B2`), then generate the remaining 17 assets in batches of 3–4 into `scripts/raw_assets/{tiles,terrain,ui}/`.
2. Run `python3 scripts/optimize_assets.py --expect-all` (verify 31 files, all budgets met, total `< 1.2 MB`).
3. Enable all 23 tile IDs, all 4 terrain types, `HAS_HERO_ASSET = true`, and `HAS_MEDAL_ASSETS = true` in `src/utils/assetRegistry.ts`.
4. Add `tests/e2e/hour2-assets.spec.ts` (verify all 31 `.webp` assets return HTTP 200 and decode with `naturalWidth > 0`, zero 404s/console errors), run `npm run test:unit && npm run build && npm run test:e2e`, and commit Phase 2.
5. Proceed strictly in order to Phase 3 (tactile animations, Basin pan-drag guard test, Tier 3 Kids Mode copy audit) and Phase 4 (4-scene mobile/desktop QA screenshots & final `HANDOFF_HOUR2.md`).
