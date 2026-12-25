import {
  NAT_DELTA,
  SITE_PLAYABLE,
  TEC_TH,
  TILES,
  WATER_PLAYABLE,
  type BoardTier,
  type HandTile,
  type MarketSlotState,
  type TileId,
} from '../contracts';
import type { SeededRng } from './rng';

export function bagPoolForTier(tier: BoardTier): readonly TileId[] {
  return tier === 'site' ? SITE_PLAYABLE : WATER_PLAYABLE;
}

export function makeBag(tier: BoardTier, rng: SeededRng): TileId[] {
  const pool = bagPoolForTier(tier);
  const bag: TileId[] = [];
  for (const tid of pool) {
    const n = tier === 'site' ? (TILES[tid].rarity === 'COM' ? 3 : 2) : TILES[tid].rarity === 'COM' ? 4 : 2;
    for (let i = 0; i < n; i++) bag.push(tid);
  }
  return rng.shuffle(bag);
}

/**
 * Draws hand up to 4 tiles. Enforces Late-Cycle Bag Pruning starting at
 * Turn (maxTurns - 2) for Watershed/Basin so unfinishable 3-turn tiles are filtered out.
 */
export function drawToFour(
  hand: HandTile[],
  bag: TileId[],
  tier: BoardTier,
  turn: number,
  maxTurns: number,
  rng: SeededRng,
): void {
  const pool = bagPoolForTier(tier);
  while (hand.length < 4) {
    if (bag.length === 0) bag.push(...makeBag(tier, rng));
    let tid = bag.pop()!;
    if (tier !== 'site' && turn >= maxTurns - 2 && TILES[tid].turns === 3) {
      const cands = pool.filter((x) => TILES[x].turns <= 2);
      tid = rng.pick(cands);
    }
    hand.push({ tid, marketBought: false });
  }
}

export function initMarket(tier: BoardTier): Record<string, MarketSlotState> {
  if (tier === 'site') {
    return {
      'COM-H2': { curve: 'FIX', base: 4, stockMax: 2, s: 0, q: 0 },
      'COM-B2': { curve: 'FIX', base: 4, stockMax: 2, s: 0, q: 0 },
      'SCA-H1': { curve: 'FIX', base: 7, stockMax: 1, s: 0, q: 0 },
      'SCA-T1': { curve: 'FIX', base: 7, stockMax: 1, s: 0, q: 0 },
    };
  }
  return {
    'COM-B1': { curve: 'NAT', base: 4, stockMax: 2, s: 0, q: 0 },
    'SCA-H1': { curve: 'NAT', base: 7, stockMax: 1, s: 0, q: 0 },
    'SCA-B2': { curve: 'NAT', base: 7, stockMax: 1, s: 0, q: 0 },
    'COM-T1': { curve: 'TEC', base: 5, floor: 2, stockMax: 2, s: 0, q: 0 },
    'SCA-T1': { curve: 'TEC', base: 8, floor: 3, stockMax: 1, s: 0, q: 0 },
    'SCA-T2': { curve: 'TEC', base: 8, floor: 3, stockMax: 1, s: 0, q: 0 },
  };
}

export function getMarketPrice(market: Record<string, MarketSlotState>, tid: TileId): number {
  const st = market[tid];
  if (!st) {
    return TILES[tid].cost;
  }
  if (st.curve === 'FIX') return st.base;
  if (st.curve === 'NAT') return st.base + NAT_DELTA[Math.min(6, Math.max(0, st.s))];
  let tier = 0;
  for (let i = 0; i < TEC_TH.length; i++) {
    if (st.q >= TEC_TH[i]) tier = i;
  }
  return Math.max(st.floor ?? 0, st.base - tier);
}

export interface MarketUpdateEvents {
  spiked: boolean;
  dropped: boolean;
}

export function updateMarketAfterBuys(
  market: Record<string, MarketSlotState>,
  buys: Record<string, [number, number]>,
): MarketUpdateEvents {
  let spiked = false;
  let dropped = false;
  for (const [tid, st] of Object.entries(market)) {
    const [ba, bb] = buys[tid] || [0, 0];
    const tot = ba + bb;
    const contested = ba > 0 && bb > 0 && tot > st.stockMax;
    if (st.curve === 'NAT') {
      if (tot === 0) {
        st.s = Math.max(0, st.s - 1);
      } else if (contested) {
        st.s = Math.min(6, st.s + 3); // Patched cap: +3 steps max on Contested Final Unit
        spiked = true;
      } else {
        st.s = Math.min(6, st.s + tot);
      }
    } else if (st.curve === 'TEC') {
      const oldP = getMarketPrice(market, tid as TileId);
      st.q += contested ? 4 : tot; // Contested Final Unit: +4 Q
      if (getMarketPrice(market, tid as TileId) < oldP) dropped = true;
    }
  }
  return { spiked, dropped };
}

/**
 * Deterministic Daily Solo Market Automa (Spec 1.7):
 * Buys 1 Nature or Tech slot unit per turn (15% Contention chance on Scarce buys).
 */
export function runDailyMarketAutoma(
  market: Record<string, MarketSlotState>,
  playerBuys: Record<string, [number, number]>,
  rng: SeededRng,
): { buys: Record<string, [number, number]>; log: string } {
  const keys = Object.keys(market) as TileId[];
  const pickTid = rng.pick(keys);
  const buys: Record<string, [number, number]> = {};
  for (const [tid, counts] of Object.entries(playerBuys)) {
    buys[tid] = [counts[0], counts[1]];
  }
  const slot = buys[pickTid] || [0, 0];
  const isScarce = TILES[pickTid].rarity === 'SCA';
  const contended = isScarce && rng.next() < 0.15;
  slot[1] += contended ? Math.max(1, market[pickTid].stockMax) : 1;
  buys[pickTid] = slot;

  const log = contended
    ? `Market Automa contended ${TILES[pickTid].short}!`
    : `Market Automa bought ${TILES[pickTid].short}`;
  return { buys, log };
}
