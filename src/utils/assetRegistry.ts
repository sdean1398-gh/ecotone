import type { TileId } from '../contracts';

export type TerrainType = 'soil' | 'river' | 'blight' | 'meadow';
export type MedalSlug = 'bronze' | 'silver' | 'gold';

// Phase 1 style-test registry (expanded to all 23 tiles + 4 terrain + hero + medals in Phase 2)
export const AVAILABLE_TILE_ASSETS: ReadonlySet<TileId> = new Set<TileId>([
  'COM-H1',
  'COM-B1',
  'COM-T1',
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
