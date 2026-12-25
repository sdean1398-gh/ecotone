import {
  MITIGATION_SET,
  MODE_CONFIG,
  TILES,
  type BoardState,
  type GameMode,
  type GrantId,
  type HandTile,
  type HexKey,
  type PlayablePillar,
  type ScoreBreakdown,
} from '../contracts';
import { hexDist, keyOf, neighborsOf, parseKey } from './hex';
import { lockBonus } from './locks';

/**
 * Exact v2 Stewardship Overhead Bracket (Anti-Snowball Passive Income):
 * Gross <= 3 Cr/t: 100% kept
 * Gross 4..7 Cr/t: 3 + floor((gross - 3) / 2)
 * Gross > 7 Cr/t: capped at 5 Cr/t net (+1 Cr stipend = 6 Cr/t max)
 */
export function calcStewardshipNet(gross: number): number {
  if (gross <= 3) return gross;
  if (gross <= 7) return 3 + Math.floor((gross - 3) / 2);
  return 5;
}

export function liquidationValue(tile: HandTile): number {
  if (tile.marketBought) return 0;
  const rarity = TILES[tile.tid].rarity;
  if (rarity === 'RES') return 5;
  if (rarity === 'SCA') return 4;
  return 2;
}

export function grossBoardIncome(board: BoardState): number {
  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  let total = 0;

  for (const [k, pt] of Object.entries(board.grid)) {
    const td = TILES[pt.tid];
    if (td.rarity === 'ANCHOR' || pt.remaining > 0) continue;
    if (pt.tid === 'COM-T2') {
      const [q, r] = parseKey(k);
      const adjBiota = neighborsOf(q, r, hexSet).some(([, , nk]) => {
        const np = board.grid[nk];
        return np && np.remaining === 0 && TILES[np.tid].pillar === 'B';
      });
      total += adjBiota ? 2 : 1;
    } else {
      total += td.yield;
    }
  }
  return total;
}

export function clusterBonusForSize(size: number): number {
  if (size < 2) return 0;
  const kc = Math.min(size, 6);
  return (kc * (kc - 1)) / 2; // 2=+1, 3=+3, 4=+6, 5=+10, 6+=+15
}

export function countUnbufferedHazards(board: BoardState): number {
  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  const matKeys = new Set<HexKey>();
  const waters: [number, number][] = [];
  const bioRemFungiKeys: HexKey[] = [];

  for (const [k, pt] of Object.entries(board.grid)) {
    if (pt.tid === 'TER-01' || pt.tid === 'TER-02') {
      waters.push(parseKey(k) as [number, number]);
    }
    if (TILES[pt.tid].rarity !== 'ANCHOR' && pt.remaining === 0) {
      matKeys.add(k);
      if (TILES[pt.tid].cancelsAdjHazard) bioRemFungiKeys.push(k);
    }
  }

  // Each matured RES-B1 cancels Runoff penalty on at most 1 adjacent HAZ-01
  const resB1CanceledHazards = new Set<HexKey>();
  for (const fk of bioRemFungiKeys) {
    const [fq, fr] = parseKey(fk);
    const adjHaz = neighborsOf(fq, fr, hexSet).find(
      ([, , nk]) => board.grid[nk]?.tid === 'HAZ-01' && !resB1CanceledHazards.has(nk),
    );
    if (adjHaz) resB1CanceledHazards.add(adjHaz[2]);
  }

  let unbuffered = 0;
  for (const [k, pt] of Object.entries(board.grid)) {
    if (pt.tid !== 'HAZ-01') continue;
    if (resB1CanceledHazards.has(k)) continue;
    const [q, r] = parseKey(k);
    const buffered = neighborsOf(q, r, hexSet).some(([nq, nr, nk]) => {
      if (!matKeys.has(nk)) return false;
      if (!MITIGATION_SET.has(board.grid[nk].tid)) return false;
      return waters.some((w) => hexDist([nq, nr], w) <= 1);
    });
    if (!buffered) unbuffered += 1;
  }
  return unbuffered;
}

export function scoreBoard(
  board: BoardState,
  grantVP = 0,
  includeHazards = true,
  contractBonusVP = 0,
  contractPenaltyVP = 0,
): ScoreBreakdown {
  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  const pBase: Record<PlayablePillar, number> = { H: 0, B: 0, T: 0 };
  let dLocks = 0;
  let locksDone = 0;
  const matKeys = new Set<HexKey>();

  for (const [k, pt] of Object.entries(board.grid)) {
    const td = TILES[pt.tid];
    if (td.rarity === 'ANCHOR' || pt.remaining > 0) continue;
    matKeys.add(k);

    let syn = false;
    if (pt.resolvedLocks.length > 0 || td.universalBridge) {
      syn = true;
      locksDone += pt.resolvedLocks.length;
      dLocks += Math.min(
        12,
        pt.resolvedLocks.reduce((s, lid) => s + lockBonus(lid, pt.tid), 0),
      );
    } else {
      const [q, r] = parseKey(k);
      for (const [, , nk] of neighborsOf(q, r, hexSet)) {
        const np = board.grid[nk];
        if (np && np.remaining === 0) {
          const ntd = TILES[np.tid];
          if (
            ntd.pillar === td.pillar ||
            np.tid === 'TER-01' ||
            np.tid === 'TER-02' ||
            np.tid === 'TER-03' ||
            np.resolvedLocks.length > 0 ||
            ntd.universalBridge
          ) {
            syn = true;
            break;
          }
        }
      }
    }

    const pillar = td.pillar as PlayablePillar;
    pBase[pillar] += syn ? td.vp : Math.floor(td.vp / 2);
  }

  let dCluster = 0;
  for (const pil of ['H', 'B', 'T'] as const) {
    const pKeys = new Set(
      [...matKeys].filter((k) => {
        const td = TILES[board.grid[k].tid];
        return td.pillar === pil || td.universalBridge;
      }),
    );
    const vis = new Set<HexKey>();
    for (const start of pKeys) {
      if (vis.has(start)) continue;
      const queue: HexKey[] = [start];
      vis.add(start);
      let sz = 0;
      while (queue.length > 0) {
        const cur = queue.shift()!;
        sz += 1;
        const [cq, cr] = parseKey(cur);
        for (const [, , nk] of neighborsOf(cq, cr, hexSet)) {
          if (pKeys.has(nk) && !vis.has(nk)) {
            vis.add(nk);
            queue.push(nk);
          }
        }
      }
      dCluster += clusterBonusForSize(sz);
    }
  }

  const dBase = pBase.H + pBase.B + pBase.T;
  const dBalance = Math.floor(1.5 * Math.min(pBase.H, pBase.B, pBase.T));

  let pHazard = 0;
  if (includeHazards) {
    pHazard += 4 * countUnbufferedHazards(board);
    for (const pt of Object.values(board.grid)) {
      if (pt.tid === 'HAZ-02') pHazard += 2;
    }
    pHazard += 2 * Object.keys(board.locks).length;
  }

  const total = Math.max(
    0,
    dBase + dCluster + dLocks + dBalance + grantVP + contractBonusVP - pHazard - contractPenaltyVP,
  );

  return {
    total,
    dBase,
    dCluster,
    dLocks,
    dBalance,
    grantVP,
    contractBonusVP,
    contractPenaltyVP,
    pHazard,
    sH: pBase.H,
    sB: pBase.B,
    sT: pBase.T,
    locksDone,
  };
}

export function largestBiotaCluster(board: BoardState): number {
  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  const biota = new Set(
    Object.entries(board.grid)
      .filter(([, p]) => p.remaining === 0 && (TILES[p.tid].pillar === 'B' || TILES[p.tid].universalBridge))
      .map(([k]) => k),
  );
  const vis = new Set<HexKey>();
  let best = 0;
  for (const s of biota) {
    if (vis.has(s)) continue;
    const q: HexKey[] = [s];
    vis.add(s);
    let c = 0;
    while (q.length > 0) {
      const cur = q.shift()!;
      c += 1;
      const [cq, cr] = parseKey(cur);
      for (const [, , nk] of neighborsOf(cq, cr, hexSet)) {
        if (biota.has(nk) && !vis.has(nk)) {
          vis.add(nk);
          q.push(nk);
        }
      }
    }
    if (c > best) best = c;
  }
  return best;
}

export function checkGrant(gid: GrantId, board: BoardState): boolean {
  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  const mat = Object.entries(board.grid).filter(
    ([, p]) => TILES[p.tid].rarity !== 'ANCHOR' && p.remaining === 0,
  );

  if (gid === 'PG-01') {
    return mat.some(
      ([, p]) =>
        p.resolvedLocks.includes('L1') &&
        (p.tid === 'SCA-H1' || p.tid === 'SCA-H2' || p.tid === 'RES-H1'),
    );
  }
  if (gid === 'PG-02') {
    const elig = new Set(
      mat
        .filter(([, p]) => p.tid === 'SCA-H1' || p.tid === 'SCA-H2' || p.tid === 'RES-H1')
        .map(([k]) => k),
    );
    const estuaryKeys = Object.entries(board.grid)
      .filter(([, p]) => p.tid === 'TER-02')
      .map(([k]) => k);
    const starts: HexKey[] = [];
    for (const ek of estuaryKeys) {
      const [eq, er] = parseKey(ek);
      for (const [, , nk] of neighborsOf(eq, er, hexSet)) {
        if (elig.has(nk) && !starts.includes(nk)) starts.push(nk);
      }
    }
    const vis = new Set<HexKey>(starts);
    const q = [...starts];
    while (q.length > 0) {
      const c = q.shift()!;
      const [cq, cr] = parseKey(c);
      for (const [, , nk] of neighborsOf(cq, cr, hexSet)) {
        if (elig.has(nk) && !vis.has(nk)) {
          vis.add(nk);
          q.push(nk);
        }
      }
    }
    return vis.size >= 3;
  }
  if (gid === 'PG-03') {
    if (!mat.some(([, p]) => p.resolvedLocks.includes('L4'))) return false;
    return largestBiotaCluster(board) >= 4;
  }
  if (gid === 'PG-04') {
    return board.remediatedCount >= 2 && !Object.values(board.grid).some((p) => p.tid === 'HAZ-02');
  }
  if (gid === 'PG-05') {
    const urb = Object.entries(board.grid)
      .filter(([, p]) => p.tid === 'HAZ-01')
      .map(([k]) => parseKey(k));
    return (
      mat.filter(
        ([k, p]) =>
          (p.tid === 'SCA-T1' || p.tid === 'COM-H2') &&
          urb.some((u) => hexDist(parseKey(k), u) === 1),
      ).length >= 2
    );
  }
  if (gid === 'PG-06') {
    return (
      mat.filter(([k, p]) => {
        if (p.tid !== 'COM-T1') return false;
        const [q, r] = parseKey(k);
        const ns = neighborsOf(q, r, hexSet);
        const ab = ns.some(
          ([, , nk]) => board.grid[nk] && board.grid[nk].remaining === 0 && TILES[board.grid[nk].tid].pillar === 'B',
        );
        const ah = ns.some(
          ([, , nk]) => board.grid[nk] && board.grid[nk].remaining === 0 && TILES[board.grid[nk].tid].pillar === 'H',
        );
        return ab && ah;
      }).length >= 2
    );
  }
  if (gid === 'PG-07') {
    const s = scoreBoard(board, 0, false);
    return s.sH >= 8 && s.sB >= 8 && s.sT >= 8;
  }
  if (gid === 'PG-08') {
    return mat.some(
      ([, p]) => p.resolvedLocks.includes('L6') && (p.tid === 'SCA-T2' || p.tid === 'RES-T2'),
    );
  }
  if (gid === 'PG-09') {
    return mat.some(([k, p]) => {
      if (p.tid !== 'SCA-B2') return false;
      const [q, r] = parseKey(k);
      const count = neighborsOf(q, r, hexSet).filter(
        ([, , nk]) => board.grid[nk] && board.grid[nk].remaining === 0 && TILES[board.grid[nk].tid].pillar === 'B',
      ).length;
      return count >= 3;
    });
  }
  if (gid === 'PG-10') {
    return (
      mat.filter(([k, p]) => {
        if (p.tid !== 'COM-T2') return false;
        const [q, r] = parseKey(k);
        return neighborsOf(q, r, hexSet).some(([, , nk]) => {
          const np = board.grid[nk];
          return np && np.remaining === 0 && (np.tid === 'COM-B1' || np.tid === 'COM-B2');
        });
      }).length >= 2
    );
  }
  if (gid === 'PG-11') {
    return mat.some(([, p]) => p.resolvedLocks.length >= 2);
  }
  if (gid === 'PG-12') {
    const uniqueRes = new Set(mat.filter(([, p]) => TILES[p.tid].rarity === 'RES').map(([, p]) => p.tid));
    return uniqueRes.size >= 2;
  }
  return false;
}

export function getMedalTier(mode: GameMode, totalVP: number): string {
  const [bronze, silver, gold] = MODE_CONFIG[mode].medals;
  if (totalVP >= gold) return 'GOLD MASTER';
  if (totalVP >= silver) return 'SILVER SKILLED';
  if (totalVP >= bronze) return 'BRONZE PASS';
  return 'KEEP RESTORING';
}
