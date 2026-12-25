import {
  BASIN_PLAYABLE,
  SITE_PLAYABLE,
  TILES,
  WATER_PLAYABLE,
  type BoardState,
  type BoardTier,
  type HexKey,
  type PlacedTile,
  type TileId,
} from '../contracts';
import { buildHexList } from './hex';
import { recomputeLocks } from './locks';

export function poolForTier(tier: BoardTier): readonly TileId[] {
  if (tier === 'site') return SITE_PLAYABLE;
  if (tier === 'watershed') return WATER_PLAYABLE;
  return BASIN_PLAYABLE;
}

export function radiusForTier(tier: BoardTier): 2 | 3 | 4 {
  if (tier === 'site') return 2;
  if (tier === 'watershed') return 3;
  return 4;
}

export function createBoard(tier: BoardTier, seedMap: Record<HexKey, TileId>): BoardState {
  const radius = radiusForTier(tier);
  const hexes = buildHexList(radius);
  const grid: Record<HexKey, PlacedTile> = {};
  for (const [k, tid] of Object.entries(seedMap)) {
    grid[k] = { tid, remaining: 0, placedTurn: 0, resolvedLocks: [] };
  }
  const locks = recomputeLocks(grid, hexes, poolForTier(tier));
  return {
    tier,
    radius,
    hexes,
    grid,
    locks,
    remediatedCount: 0,
    builtRes: [],
  };
}

export function cloneBoard(board: BoardState): BoardState {
  const grid: Record<HexKey, PlacedTile> = {};
  for (const [k, pt] of Object.entries(board.grid)) {
    grid[k] = {
      tid: pt.tid,
      remaining: pt.remaining,
      placedTurn: pt.placedTurn,
      resolvedLocks: [...pt.resolvedLocks],
    };
  }
  const locks = recomputeLocks(grid, board.hexes, poolForTier(board.tier));
  return {
    tier: board.tier,
    radius: board.radius,
    hexes: board.hexes,
    grid,
    locks,
    remediatedCount: board.remediatedCount,
    builtRes: [...board.builtRes],
  };
}

export function placeTile(
  board: BoardState,
  k: HexKey,
  tid: TileId,
  turn: number,
  buildTurnsOverride?: number,
): void {
  if (board.grid[k] && board.grid[k].tid === 'HAZ-02') {
    board.remediatedCount += 1;
  }
  const td = TILES[tid];
  const lock = board.locks[k];
  // Universal Bridge (RES-T2) satisfies ALL matching axes on the hex simultaneously
  const resolved = lock ? (td.universalBridge ? [...lock.allLids] : [...lock.lids]) : [];
  const bt = buildTurnsOverride !== undefined ? buildTurnsOverride : board.tier === 'site' ? 1 : td.turns;
  board.grid[k] = {
    tid,
    remaining: bt,
    placedTurn: turn,
    resolvedLocks: resolved,
  };
  if (td.rarity === 'RES' && !board.builtRes.includes(tid)) {
    board.builtRes.push(tid);
  }
}

export function tickBoard(board: BoardState): HexKey[] {
  const maturedKeys: HexKey[] = [];
  for (const [k, pt] of Object.entries(board.grid)) {
    if (pt.remaining > 0) {
      pt.remaining -= 1;
      if (pt.remaining === 0) {
        maturedKeys.push(k);
      }
    }
  }
  return maturedKeys;
}

export function refreshBoardLocks(board: BoardState): void {
  board.locks = recomputeLocks(board.grid, board.hexes, poolForTier(board.tier));
}
