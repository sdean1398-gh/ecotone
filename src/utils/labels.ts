import {
  KIDS_LOCKS,
  KIDS_TILES,
  LOCK_PLAIN,
  TILES,
  type LockId,
  type TileId,
} from '../contracts';

export function tName(tid: TileId, kidsMode: boolean): string {
  return kidsMode ? KIDS_TILES[tid].name : TILES[tid].name;
}

export function tShort(tid: TileId, kidsMode: boolean): string {
  return kidsMode ? KIDS_TILES[tid].short : TILES[tid].short;
}

export function tFact(tid: TileId, kidsMode: boolean): string {
  return kidsMode ? KIDS_TILES[tid].fact : TILES[tid].fact;
}

export function lLabel(lid: LockId, kidsMode: boolean): string {
  return kidsMode ? KIDS_LOCKS[lid] : LOCK_PLAIN[lid];
}

export function curUnit(kidsMode: boolean): string {
  return kidsMode ? 'Coins' : 'Cr';
}

export function ptUnit(kidsMode: boolean): string {
  return kidsMode ? 'Pts' : 'VP';
}
