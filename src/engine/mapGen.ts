import { DIRS, type BoardTier, type HexCoord, type HexKey, type TileId } from '../contracts';
import { poolForTier, radiusForTier } from './board';
import { buildHexList, hexDist, keyOf } from './hex';
import { recomputeLocks } from './locks';
import { createRng } from './rng';

export interface GeneratedMapResult {
  seedMap: Record<HexKey, TileId>;
  primaryLockKey: HexKey;
}

const CANONICAL_MAPS: Record<BoardTier, GeneratedMapResult> = {
  site: {
    seedMap: {
      '-1,0': 'TER-01',
      '0,0': 'TER-01',
      '2,0': 'HAZ-01',
      '-1,2': 'HAZ-02',
      '-2,1': 'TER-03',
    },
    primaryLockKey: '1,0',
  },
  watershed: {
    seedMap: {
      '-2,1': 'TER-01',
      '-1,1': 'TER-01',
      '0,0': 'TER-02',
      '2,-2': 'HAZ-01',
      '1,-2': 'HAZ-01',
      '-1,-1': 'HAZ-02',
      '1,2': 'HAZ-02',
      '-2,2': 'TER-03',
      '0,3': 'TER-03',
    },
    primaryLockKey: '1,-1',
  },
  basin: {
    seedMap: {
      '-3,2': 'TER-01',
      '-2,2': 'TER-01',
      '-1,1': 'TER-01',
      '0,1': 'TER-01',
      '1,0': 'TER-02',
      '3,-2': 'HAZ-01',
      '2,-3': 'HAZ-01',
      '-1,-2': 'HAZ-01',
      '-2,-1': 'HAZ-02',
      '0,-2': 'HAZ-02',
      '2,2': 'HAZ-02',
      '-3,0': 'TER-03',
      '-1,3': 'TER-03',
    },
    primaryLockKey: '2,-1',
  },
};

/**
 * 5-Constraint Procedural Mirrored Map Generator:
 * 1. Continuous River Spine ending in TER-02 Estuary (Watershed/Basin) at radius <= 1.
 * 2. Guaranteed Turn-1 L1 Runoff Lock (HAZ-01 #1 at exact 180° dist 2 from river/estuary).
 * 3. Secondary HAZ-01 spacing within dist <= 2 of water (not overlapping primary L1 lock).
 * 4. Degraded Soil HAZ-02 (1 Site, 2 Watershed, 3 Basin) near water/forest.
 * 5. Remnant Forest TER-03 (1 Site, 2 Watershed/Basin) spaced dist 2-3 for Corridor bridging.
 */
export function generateMirroredMap(tier: BoardTier, seed?: string | number): GeneratedMapResult {
  const rng = createRng(seed);
  const radius = radiusForTier(tier);
  const hexes = buildHexList(radius);
  const hexSet = new Set(hexes.map(([q, r]) => keyOf(q, r)));
  const pool = poolForTier(tier);

  const targetRiverLen = tier === 'site' ? 2 : tier === 'watershed' ? 3 : 5;
  const haz1Total = tier === 'site' ? 1 : tier === 'watershed' ? 2 : 3;
  const blightNeed = tier === 'site' ? 1 : tier === 'watershed' ? 2 : 3;
  const forestNeed = tier === 'site' ? 1 : 2;

  for (let attempt = 0; attempt < 80; attempt++) {
    const map: Record<HexKey, TileId> = {};
    const used = new Set<HexKey>();

    // 1. Continuous River Spine anchored near center (Estuary at radius <= 1 for Watershed/Basin)
    const inner = hexes.filter(([q, r]) => hexDist([q, r], [0, 0]) <= 1);
    const r0 = rng.pick(inner);
    const riverCoords: HexCoord[] = [r0];
    used.add(keyOf(r0[0], r0[1]));

    while (riverCoords.length < targetRiverLen) {
      const last = riverCoords[riverCoords.length - 1];
      const nexts = DIRS.map(([dq, dr]): HexCoord => [last[0] + dq, last[1] + dr]).filter(([q, r]) => {
        const k = keyOf(q, r);
        if (!hexSet.has(k) || used.has(k)) return false;
        if (tier === 'site' && hexDist([q, r], [0, 0]) > 1) return false;
        return true;
      });
      if (!nexts.length) break;
      const nxt = rng.pick(nexts);
      riverCoords.push(nxt);
      used.add(keyOf(nxt[0], nxt[1]));
    }
    if (riverCoords.length < targetRiverLen) continue;

    riverCoords.forEach(([q, r], idx) => {
      const tid: TileId = tier !== 'site' && idx === 0 ? 'TER-02' : 'TER-01';
      map[keyOf(q, r)] = tid;
    });

    // 2. Guaranteed Turn-1 L1 Runoff Lock
    const l1Cands: { midKey: HexKey; hazKey: HexKey; hazCoord: HexCoord }[] = [];
    for (const [rq, rr] of riverCoords) {
      for (const [dq, dr] of DIRS) {
        const mid: HexCoord = [rq + dq, rr + dr];
        const opp: HexCoord = [rq + 2 * dq, rr + 2 * dr];
        const mk = keyOf(mid[0], mid[1]);
        const ok = keyOf(opp[0], opp[1]);
        if (hexSet.has(mk) && hexSet.has(ok) && !used.has(mk) && !used.has(ok)) {
          l1Cands.push({ midKey: mk, hazKey: ok, hazCoord: opp });
        }
      }
    }
    if (!l1Cands.length) continue;

    const l1 = rng.pick(l1Cands);
    map[l1.hazKey] = 'HAZ-01';
    used.add(l1.hazKey);
    const reservedLock = new Set<HexKey>([l1.midKey]);

    // 3. Secondary HAZ-01 hexes (Watershed: 1 extra, Basin: 2 extra)
    let okHaz1 = true;
    for (let i = 1; i < haz1Total; i++) {
      const hCands = hexes.filter(([q, r]) => {
        const k = keyOf(q, r);
        return (
          !used.has(k) &&
          !reservedLock.has(k) &&
          riverCoords.some((rc) => hexDist([q, r], rc) <= 2)
        );
      });
      if (!hCands.length) {
        okHaz1 = false;
        break;
      }
      const h = rng.pick(hCands);
      const hk = keyOf(h[0], h[1]);
      map[hk] = 'HAZ-01';
      used.add(hk);
    }
    if (!okHaz1) continue;

    // 4. Degraded Soil (HAZ-02)
    let okBlight = true;
    for (let i = 0; i < blightNeed; i++) {
      const cands = hexes.filter(([q, r]) => {
        const k = keyOf(q, r);
        return (
          !used.has(k) &&
          !reservedLock.has(k) &&
          riverCoords.some((rc) => hexDist([q, r], rc) <= 2)
        );
      });
      if (!cands.length) {
        okBlight = false;
        break;
      }
      const b = rng.pick(cands);
      const bk = keyOf(b[0], b[1]);
      map[bk] = 'HAZ-02';
      used.add(bk);
    }
    if (!okBlight) continue;

    // 5. Remnant Forest (TER-03), spaced dist 2-3 when multiple
    const placedForests: HexCoord[] = [];
    let okForest = true;
    for (let i = 0; i < forestNeed; i++) {
      const cands = hexes.filter(([q, r]) => {
        const k = keyOf(q, r);
        if (used.has(k) || reservedLock.has(k)) return false;
        if (
          placedForests.length > 0 &&
          !placedForests.every((fc) => {
            const d = hexDist([q, r], fc);
            return d >= 2 && d <= 3;
          })
        ) {
          return false;
        }
        return true;
      });
      if (!cands.length) {
        okForest = false;
        break;
      }
      const f = rng.pick(cands);
      placedForests.push(f);
      const fk = keyOf(f[0], f[1]);
      map[fk] = 'TER-03';
      used.add(fk);
    }
    if (!okForest) continue;

    // Verify guaranteed L1 lock via actual lock recomputation
    const grid = Object.fromEntries(
      Object.entries(map).map(([k, tid]) => [k, { tid, remaining: 0, placedTurn: 0, resolvedLocks: [] }]),
    );
    const locks = recomputeLocks(grid, hexes, pool);
    if (!locks[l1.midKey] || !locks[l1.midKey].allLids.includes('L1')) continue;

    return { seedMap: map, primaryLockKey: l1.midKey };
  }

  return {
    seedMap: { ...CANONICAL_MAPS[tier].seedMap },
    primaryLockKey: CANONICAL_MAPS[tier].primaryLockKey,
  };
}
