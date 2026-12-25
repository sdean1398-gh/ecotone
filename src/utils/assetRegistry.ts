import type { TileId } from '../contracts';

export type TerrainType = 'soil' | 'river' | 'blight' | 'meadow';
export type MedalSlug = 'bronze' | 'silver' | 'gold';

// Branch B partial Phase 2 registry (12 generated tiles + soil; 18 assets pending quota reset)
export const AVAILABLE_TILE_ASSETS: ReadonlySet<TileId> = new Set<TileId>([
  'TER-01',
  'TER-02',
  'TER-03',
  'HAZ-01',
  'HAZ-02',
  'COM-H1',
  'COM-H2',
  'COM-B1',
  'COM-T1',
  'COM-T2',
  'SCA-H2',
  'SCA-B1',
]);

export const AVAILABLE_TERRAIN_ASSETS: ReadonlySet<TerrainType> = new Set<TerrainType>([
  'soil',
]);

export const HAS_HERO_ASSET = false;
export const HAS_MEDAL_ASSETS = false;

export function tileAssetUrl(tid: TileId): string {
  return `/assets/tiles/${tid}.webp`;
}

export function terrainAssetUrl(type: TerrainType): string {
  return `/assets/terrain/${type}.webp`;
}

export const HERO_ASSET_URL = '/assets/ui/welcome-hero.webp';

export function medalAssetUrl(tier: MedalSlug): string {
  return `/assets/ui/medal-${tier}.webp`;
}
