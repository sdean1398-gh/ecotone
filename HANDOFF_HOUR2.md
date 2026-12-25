# ECOTONE — Hour 2 Visual Overhaul Final Handoff (`HANDOFF_HOUR2.md`)

> **Status:** **COMPLETE** — All 4 phases of the Hour-2 Visual Overhaul & Tactile Polish sprint are finished, verified against the 5-Expert Visual QA Rubric, and passing **25/25 Vitest**, **8/8 Playwright**, and clean TypeScript/Vite production build with **zero rules regression**.

---

## 1. Hour-2 Commit History

| Phase | Commit | Summary |
| :--- | :--- | :--- |
| **Phase 1** | `ab567c4` | Botanical field-journal theme, hex-masked WebP renderer w/ SVG fallback, `optimize_assets.py`, 3-tile style test + `soil` (`screenshots/phase1-style-test.png`) |
| **Pause Note** | `71971ac` | Initial paused handoff during image-generation quota cooldown |
| **Phase 2 (Partial)** | `e247d73` | Restyled remaining modals/banners, wired meadow/river/blight layers, cluster edge glow & hazard caution halos, 12 tiles + `soil` (`100.8 KB`) |
| **Phase 3** | `0041d9c` | Tactile motion keyframes (`matureBloom`, `lockLatchRipple`, `riverShimmer`, `tipRingPulse`, `prefers-reduced-motion`), foundation circular progress ring, Basin pan-drag guard spec, full Tier 3 Kids Mode copy audit (`tests/e2e/hour2-phase3.spec.ts`) |
| **Phase 2 (23 Tiles)** | `99aa54d` | Optimized & registered all 23 playable tiles (`24/31` live, `198.5 KB`) |
| **Phase 2 (Complete)** | `ad30928` | Optimized & enabled remaining 3 terrain textures, Welcome Hero Banner, and 3 Eco-Steward Medallions (`31/31` live, `285.0 KB`), added Gate 2 test (`tests/e2e/hour2-assets.spec.ts`) |
| **Phase 4 (Final)** | *(this commit)* | 4-scene mobile/desktop QA captures (`scripts/capture_qa.mjs`, `screenshots/qa-*.png`), 3 QA polish fixes (`ContractsModal`, `ResearchModal`, `EndMatchModal`), final regression, and this handoff |

*Hour-1 baseline commits prior to Hour 2: `4396f27`, `12d5bf2`, `ca19498`, `1e91129`, `311417d`.*

---

## 2. Final Asset Inventory (**31 / 31 WebP**, `285.0 KB` / `1228.8 KB` Budget)

All assets compressed with `python3 scripts/optimize_assets.py --expect-all` at WebP quality `82` (`372K` on disk — **23%** of the `1.2 MB` cap). Raw sources remain in gitignored `scripts/raw_assets/`.

| Category | Count | Path | Dimensions | Size Range | Budget |
| :--- | :---: | :--- | :--- | ---: | ---: |
| **Playable Tiles** | 23 / 23 | `public/assets/tiles/<ID>.webp` | `256×256` | `6.6`–`10.8 KB` | `<= 25 KB` each |
| **Base Terrain** | 4 / 4 | `public/assets/terrain/{soil,river,blight,meadow}.webp` | `256×256` | `1.1`–`2.7 KB` | `<= 20 KB` each |
| **Welcome Hero** | 1 / 1 | `public/assets/ui/welcome-hero.webp` | `640×260` | `53.8 KB` | `<= 75 KB` |
| **Medallions** | 3 / 3 | `public/assets/ui/medal-{bronze,silver,gold}.webp` | `256×256` | `8.4`–`9.2 KB` | `<= 25 KB` each |
| **Total** | **31 / 31** | `public/assets/` | — | **`285.0 KB`** | **`< 1228.8 KB`** |

`TileIcon.tsx`, `HexBoard.tsx`, `WelcomeModal.tsx`, and `EndMatchModal.tsx` retain automatic SVG / graceful `onError` fallbacks if any WebP fails to load.

---

## 3. Final Verification Results

- **Zero Rules Regression Guardrail:** `git diff --name-only src/contracts.ts src/engine/` is **empty** across the entire Hour-2 sprint.
- **Vitest (`npm run test:unit`):** `3 passed (3)` files, **`25 passed (25)`** tests (`daily.test.ts` 4, `engine.test.ts` 13, `basin.test.ts` 8).
- **Playwright (`npm run test:e2e -- --workers=1`):** **`8 passed (8)`** in `17.5s` (zero console/page errors, zero HTTP >= 400):
  1. `hour2-assets.spec.ts` — All 31 WebP assets return HTTP `200`, decode to exact target dimensions (`640×260` hero, `256×256` tiles/terrain/medals), zero 404/console errors across Welcome, Watershed, Basin, and EndMatch.
  2. `hour2-phase3.spec.ts` — Basin `390×844` pan-drag guard (`> 8px` drag pans without staging; 0px tap stages), `river-shimmer` + `prefers-reduced-motion: reduce`, `foundation-ring`, and Tier 3 `Kids: ON` copy audit across Research & Contracts modals.
  3. `phase2-parity.spec.ts` (3 tests) — Tour, Tutorial, Kids Mode, UI tools (`390×844` & `1280×800`), plus full 8-turn Site + 13-turn Watershed matches to Medal screen.
  4. `phase3a-daily.spec.ts` — Deterministic Daily Solo seed, `localStorage` persistence, and Share Result clipboard flow.
  5. `phase3b-basin.spec.ts` (2 tests) — 61-hex Basin zoom/pan, Research Tree, and Contracts (`390×844` & `1280×800`).
- **Production Build (`npm run build`):** `tsc -b && vite build` exited `0` (`dist/index.html 1.02 kB`, `index-CFdYqxuh.css 27.39 kB`, `index-BUo_e4HU.js 304.69 kB`).

---

## 4. 5-Expert Visual QA Rubric Sign-Off (`screenshots/qa-*.png`)

All 4 scenes captured cleanly via `scripts/capture_qa.mjs` at both `390×844` (mobile) and `1280×800` (desktop), `overflow=0`, zero console/HTTP errors:
- **Scene 1 — Welcome + Hero:** `qa-1-welcome-mobile.png`, `qa-1-welcome-desktop.png`
- **Scene 2 — Watershed Mid-Match:** `qa-2-watershed-mobile.png`, `qa-2-watershed-desktop.png` (clusters, sepia Foundation blueprints + gold countdown rings, `BOT:` ghost, meadow washes)
- **Scene 3 — Basin 61-Hex & Kids Mode Modals:** `qa-3-basin-board-{mobile,desktop}.png`, `qa-3-basin-kids-{mobile,desktop}.png`, `qa-3-contracts-kids-mobile.png`
- **Scene 4 — End-of-Match Medallion + Share Result:** `qa-4-endmatch-mobile.png` (Silver `83 VP`), `qa-4-endmatch-desktop.png` (Gold `111 VP`)

**Rubric Pass:**
1. **Board-Game Art Director:** Cohesive watercolor-and-ink miniature diorama aesthetic across all 23 tiles, terrain washes, panoramic hero banner, and minted medallions; warm `#F6F2E8` / `#FDFBF6` parchment palette with zero dark-mode leftovers.
2. **Mobile Strategy UX Designer:** Hydro/Bio/Tech/Hazards/Locks/Ghosts read clearly at `390×844`; zero horizontal overflow across all screens; Basin `> 8px` pan-drag guard prevents accidental placements.
3. **Ecological Illustrator:** Placed tiles transform muted soil into soft restored `#DCE8D0` meadow washes; same-pillar cluster edge glow connects adjacent restored hexes.
4. **Accessibility & Youth (Ages 7–11) Designer:** Solid/dotted/dashed rims + top-vertex pips stay razor legible over WebP art; `Kids: ON` simplifies all screens including Tier 3 Research (`Team Science Lab`) and Contracts (`Bonus Missions`).
5. **Game Feel & Motion Designer:** Sepia Foundation blueprints + gold circular countdown rings distinguish under-construction tiles from full-color matured tiles; `matureBloom`, `lockLatchRipple`, `riverShimmer`, `tipRingPulse`, and `+VP` floaters respect `prefers-reduced-motion` and use `pointer-events: none`.

**3 QA Polish Fixes Applied & Re-Verified in Phase 4:**
1. `ContractsModal.tsx`: added `gap-x-2 gap-y-0.5 flex-wrap` between active progress and `Win/Miss` rewards and `shrink-0 whitespace-nowrap` (`7t left · T9`) on the deadline pill.
2. `ResearchModal.tsx`: suppressed the `Open (+0 Coins fee)` royalty badge when `def.royalty === 0` (Row 1 nodes).
3. `EndMatchModal.tsx`: cropped the medallion parchment margin cleanly inside a `76×76` circular `overflow-hidden` rim frame (`scale-[1.38]`) so Bronze/Silver/Gold coins fill edge-to-edge.

---

## 5. Readiness Checklist for Hour 3 (Online 2v2 Multiplayer)

The codebase is clean, modular, contract-locked, and production-ready for Hour 3:
- **Deterministic Engine:** All rules live strictly inside framework-agnostic `src/engine/` modules driven by `src/contracts.ts` and seeded RNG (`src/engine/rng.ts`).
- **Next Tasks for Hour 3:**
  1. Connect Firebase/Firestore (or WebSocket room service) + room codes & anonymous/Google sign-in.
  2. Replace local Teammate Bot (`partnerGhost`) and Rival AI (`r1Act`/`r2Act`) with live networked player intents inside a lockstep turn-commit barrier.
  3. Broadcast live staged intent / teammate ghost previews and escrow states before simultaneous `resolveTurn()` execution.
  4. Resolve shared market contention, Research first-mover ties, and Public Grant splits deterministically on the authoritative host/cloud function using the existing `src/engine/` reducers.
  5. *(Optional minor polish)* Translate `GRANT` pill descriptions (e.g., `Apex Charter` `RES-*` label) in `Kids: ON` mode via `src/utils/labels.ts` without touching `src/contracts.ts`.
