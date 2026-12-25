import {
  AXES,
  LOCK_PRI,
  LOCK_TIER,
  TILES,
  type BoardState,
  type HexCoord,
  type HexKey,
  type LockId,
  type LockInfo,
  type PlacedTile,
  type TileId,
} from '../contracts';
import { keyOf } from './hex';

export function matchLockPair(
  tidA: TileId,
  tidB: TileId,
  allowedPool: readonly TileId[],
): [LockId, TileId[]] | null {
  const pair = new Set<TileId>([tidA, tidB]);
  const ta = TILES[tidA];
  const tb = TILES[tidB];
  const forests = new Set<TileId>(['TER-03', 'SCA-B1']);
  let res: [LockId, TileId[]] | null = null;

  if (pair.has('HAZ-01') && (pair.has('TER-01') || pair.has('TER-02'))) {
    const leg: TileId[] = ['SCA-H1', 'COM-H2', 'RES-H1', 'RES-T1', 'RES-T2'];
    if (pair.has('TER-02')) leg.push('SCA-H2');
    res = ['L1', leg];
  } else if (
    pair.has('TER-02') &&
    ((ta.pillar === 'T' && ta.rarity !== 'ANCHOR') || (tb.pillar === 'T' && tb.rarity !== 'ANCHOR'))
  ) {
    res = ['L2', ['SCA-H2', 'SCA-H1', 'RES-H1', 'RES-T2']];
  } else if (pair.has('HAZ-02') && (pair.has('TER-01') || pair.has('TER-02'))) {
    res = ['L3', ['COM-H2', 'SCA-H1', 'SCA-B2', 'RES-B1', 'RES-T2']];
  } else if (forests.has(tidA) && forests.has(tidB)) {
    res = ['L4', ['COM-B2', 'SCA-B2', 'SCA-T2', 'RES-B2', 'RES-T2']];
  } else if (
    (forests.has(tidA) && (tidB === 'TER-01' || tidB === 'TER-02')) ||
    (forests.has(tidB) && (tidA === 'TER-01' || tidA === 'TER-02'))
  ) {
    res = ['L5', ['COM-H1', 'SCA-H1', 'SCA-H2', 'COM-B1', 'RES-H1', 'RES-T2']];
  } else if ((tidA === 'HAZ-01' && forests.has(tidB)) || (tidB === 'HAZ-01' && forests.has(tidA))) {
    res = ['L6', ['SCA-T2', 'SCA-T1', 'COM-B2', 'RES-T1', 'RES-T2']];
  } else if (
    (tidA === 'HAZ-01' && tb.pillar === 'H' && tb.rarity !== 'ANCHOR') ||
    (tidB === 'HAZ-01' && ta.pillar === 'H' && ta.rarity !== 'ANCHOR')
  ) {
    res = ['L7', ['SCA-T1', 'COM-H2', 'RES-H2', 'RES-T1', 'RES-T2']];
  } else if (
    (ta.pillar === 'T' && ta.rarity !== 'ANCHOR' && tb.pillar === 'B' && tb.rarity !== 'ANCHOR') ||
    (tb.pillar === 'T' && tb.rarity !== 'ANCHOR' && ta.pillar === 'B' && ta.rarity !== 'ANCHOR')
  ) {
    res = ['L8', ['COM-T1', 'COM-T2', 'COM-B2', 'RES-T2']];
  }

  if (!res) return null;
  const filtered = res[1].filter((x) => allowedPool.includes(x));
  return filtered.length ? [res[0], filtered] : null;
}

export function lockBonus(lid: LockId, tid: TileId): number {
  if (lid === 'L1') return tid === 'COM-H2' ? 4 : 6;
  if (lid === 'L2') return 6;
  if (lid === 'L3') return tid === 'RES-B1' ? 6 : 4;
  if (lid === 'L4' || lid === 'L6') return tid === 'COM-B2' ? 4 : 6;
  return 4;
}

interface AxisMatch {
  lid: LockId;
  legal: Set<TileId>;
  a1: HexCoord;
  a2: HexCoord;
}

export function recomputeLocks(
  grid: Record<HexKey, PlacedTile>,
  hexes: readonly HexCoord[],
  allowedPool: readonly TileId[],
): Record<HexKey, LockInfo> {
  const locks: Record<HexKey, LockInfo> = {};

  for (const [q, r] of hexes) {
    const k = keyOf(q, r);
    if (grid[k]) continue;

    const axisMatches: AxisMatch[] = [];
    for (const [[dq1, dr1], [dq2, dr2]] of AXES) {
      const k1 = keyOf(q + dq1, r + dr1);
      const k2 = keyOf(q + dq2, r + dr2);
      const p1 = grid[k1];
      const p2 = grid[k2];
      if (p1 && p2) {
        const m = matchLockPair(p1.tid, p2.tid, allowedPool);
        if (m) {
          axisMatches.push({
            lid: m[0],
            legal: new Set(m[1]),
            a1: [q + dq1, r + dr1],
            a2: [q + dq2, r + dr2],
          });
        }
      }
    }

    if (axisMatches.length === 0) continue;

    const allLids = axisMatches.map((m) => m.lid);
    const allAxes = axisMatches.map((m) => [m.a1, m.a2] as const);

    if (axisMatches.length === 1) {
      locks[k] = {
        lids: [axisMatches[0].lid],
        allLids,
        legal: [...axisMatches[0].legal],
        axes: [[axisMatches[0].a1, axisMatches[0].a2]],
        allAxes,
        isMultiAxis: false,
      };
      continue;
    }

    // Step 1: Set Intersection First
    let inter = new Set<TileId>(axisMatches[0].legal);
    for (let i = 1; i < axisMatches.length; i++) {
      inter = new Set([...inter].filter((x) => axisMatches[i].legal.has(x)));
    }
    // Check non-universal intersection first so RES-T2 alone doesn't mask a priority conflict
    const standardInter = [...inter].filter((x) => x !== 'RES-T2');
    if (standardInter.length > 0) {
      locks[k] = {
        lids: allLids,
        allLids,
        legal: [...inter],
        axes: allAxes,
        allAxes,
        isMultiAxis: true,
      };
    } else {
      // Step 2: Priority Tier Override (P1 > P2 > P3), tie-break lowest Lock ID
      const bestTier = Math.min(...axisMatches.map((x) => LOCK_TIER[x.lid]));
      const tierMatches = axisMatches
        .filter((x) => LOCK_TIER[x.lid] === bestTier)
        .sort((a, b) => LOCK_PRI[a.lid] - LOCK_PRI[b.lid]);
      const win = tierMatches[0];
      const legalSet = new Set<TileId>(win.legal);
      if (allowedPool.includes('RES-T2')) legalSet.add('RES-T2');
      locks[k] = {
        lids: [win.lid],
        allLids,
        legal: [...legalSet],
        axes: [[win.a1, win.a2]],
        allAxes,
        isMultiAxis: true,
      };
    }
  }

  return locks;
}

export function isTileLegalForLock(lock: LockInfo, tid: TileId): boolean {
  if (TILES[tid].universalBridge) return true;
  return lock.legal.includes(tid);
}

export function legalHexesFor(
  board: BoardState,
  tid: TileId,
  excludedSet: ReadonlySet<HexKey> = new Set(),
): HexKey[] {
  const td = TILES[tid];
  // Max-1 Unique Landmark Cap for RES-* tiles per team
  if (td.rarity === 'RES' && board.builtRes.includes(tid)) {
    return [];
  }

  const out: HexKey[] = [];
  for (const [q, r] of board.hexes) {
    const k = keyOf(q, r);
    if (excludedSet.has(k)) continue;
    const placed = board.grid[k];
    if (placed) {
      if (placed.tid === 'HAZ-02' && td.remediator) out.push(k);
    } else if (board.locks[k]) {
      if (isTileLegalForLock(board.locks[k], tid)) out.push(k);
    } else {
      out.push(k);
    }
  }
  return out;
}
