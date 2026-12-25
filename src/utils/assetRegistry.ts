import type { TileId } from '../contracts';

export type TerrainType = 'soil' | 'river' | 'blight' | 'meadow';
export type MedalSlug = 'bronze' | 'silver' | 'gold';

// Complete Hour 2 art pack: 23 playable tiles + 4 terrain + welcome hero + 3 medallions (31 WebP assets)
export const AVAILABLE_TILE_ASSETS: ReadonlySet<TileId> = new Set<TileId>([
  'TER-01',
  'TER-02',
  'TER-03',
  'HAZ-01',
  'HAZ-02',
  'COM-H1',
  'COM-H2',
  'COM-B1',
  'COM-B2',
  'COM-T1',
  'COM-T2',
  'SCA-H1',
  'SCA-H2',
  'SCA-B1',
  'SCA-B2',
  'SCA-T1',
  'SCA-T2',
  'RES-H1',
  'RES-H2',
  'RES-B1',
  'RES-B2',
  'RES-T1',
  'RES-T2',
]);

export const AVAILABLE_TERRAIN_ASSETS: ReadonlySet<TerrainType> = new Set<TerrainType>([
  'soil',
  'river',
  'blight',
  'meadow',
]);

export const HAS_HERO_ASSET = true;
export const HAS_MEDAL_ASSETS = true;

const BASE = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export function tileAssetUrl(tid: TileId): string {
  return `${BASE}assets/tiles/${tid}.webp`;
}

export function terrainAssetUrl(type: TerrainType): string {
  return `${BASE}assets/terrain/${type}.webp`;
}

export const HERO_ASSET_URL = `${BASE}assets/ui/welcome-hero.webp`;

export function medalAssetUrl(tier: MedalSlug): string {
  return `${BASE}assets/ui/medal-${tier}.webp`;
}
