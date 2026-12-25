// =============================================================================
// ECOTONE — Locked Production Contracts (v2 Simulation-Validated Ruleset)
// Defines all shared types, static data tables, state shapes, and test hooks
// across Tiers 1 (Site), 2 (Watershed), Daily Solo, and 3 (Basin).
// =============================================================================

export type HexCoord = readonly [number, number];
export type HexKey = string; // `${q},${r}`

export type Pillar = 'H' | 'B' | 'T' | 'HAZ';
export type PlayablePillar = 'H' | 'B' | 'T';
export type MarketCurve = 'ANCHOR' | 'FIX' | 'NAT' | 'TEC';
export type TileRarity = 'ANCHOR' | 'COM' | 'SCA' | 'RES';

export type TileId =
  | 'TER-01'
  | 'TER-02'
  | 'TER-03'
  | 'HAZ-01'
  | 'HAZ-02'
  | 'COM-H1'
  | 'COM-H2'
  | 'COM-B1'
  | 'COM-B2'
  | 'COM-T1'
  | 'COM-T2'
  | 'SCA-H1'
  | 'SCA-H2'
  | 'SCA-B1'
  | 'SCA-B2'
  | 'SCA-T1'
  | 'SCA-T2'
  | 'RES-H1'
  | 'RES-H2'
  | 'RES-B1'
  | 'RES-B2'
  | 'RES-T1'
  | 'RES-T2';

export type LockId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8';
export type BoardTier = 'site' | 'watershed' | 'basin';
export type GameMode = 'site' | 'watershed' | 'daily' | 'basin';
export type RivalDifficulty = 'easy' | 'med' | 'hard';
export type TeamId = 'A' | 'B';

export type ResearchNodeId =
  | 'R-H0'
  | 'R-H1'
  | 'R-H2'
  | 'R-B0'
  | 'R-B1'
  | 'R-B2'
  | 'R-T0'
  | 'R-T1'
  | 'R-T2';

export type GrantId =
  | 'PG-01'
  | 'PG-02'
  | 'PG-03'
  | 'PG-04'
  | 'PG-05'
  | 'PG-06'
  | 'PG-07'
  | 'PG-08'
  | 'PG-09'
  | 'PG-10'
  | 'PG-11'
  | 'PG-12';

export type ContractId = 'SG-01' | 'SG-02' | 'SG-03' | 'SG-04' | 'SG-05' | 'SG-06';

export interface TileDef {
  id: TileId;
  name: string;
  short: string;
  pillar: Pillar;
  curve: MarketCurve;
  rarity: TileRarity;
  cost: number;
  floor?: number;
  turns: number;
  yield: number;
  vp: number;
  remediator?: boolean;
  cancelsAdjHazard?: boolean;
  universalBridge?: boolean;
  researchNode?: ResearchNodeId;
  fact: string;
}

export interface KidsTileLabel {
  name: string;
  short: string;
  fact: string;
}

export interface GrantDef {
  id: GrantId;
  name: string;
  vp: number;
  cr: number;
  desc: string;
  tier: 'watershed' | 'basin';
}

export interface ResearchNodeDef {
  id: ResearchNodeId;
  name: string;
  track: PlayablePillar;
  row: 1 | 2 | 3;
  prereqs: readonly ResearchNodeId[];
  labTurns: 1 | 2;
  totalCost: number;
  costPerTurn: number;
  unlocksTile?: TileId;
  reducesTimerOf?: TileId;
  exclusivityTurns: number;
  royalty: number;
  citationBonus: number;
  effect: string;
}

export interface ContractDef {
  id: ContractId;
  name: string;
  upfrontCr: number;
  deadlineTurns: number;
  passVP: number;
  failVP: number;
  desc: string;
}

export interface ModeConfig {
  mode: GameMode;
  tier: BoardTier;
  label: string;
  radius: 2 | 3 | 4;
  hexCount: 19 | 37 | 61;
  maxTurns: number;
  startCredits: number;
  medals: readonly [number, number, number]; // [Bronze, Silver, Gold]
}

// =============================================================================
// Static Rules & Data Tables
// =============================================================================

export const DIRS: readonly HexCoord[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];

export const AXES: readonly (readonly [HexCoord, HexCoord])[] = [
  [[1, 0], [-1, 0]],
  [[0, 1], [0, -1]],
  [[1, -1], [-1, 1]],
];

export const PILLAR_NAME: Record<Pillar, string> = {
  H: 'Water',
  B: 'Nature',
  T: 'Tech',
  HAZ: 'Hazard',
};

export const DIFF_LABELS: Record<RivalDifficulty, string> = {
  easy: 'Easy',
  med: 'Medium',
  hard: 'Hard',
};

export const TILES: Record<TileId, TileDef> = {
  // Table A: Pre-Seeded Base Terrain & Hazards (5 Anchors)
  'TER-01': {
    id: 'TER-01',
    name: 'River',
    short: 'River',
    pillar: 'H',
    curve: 'ANCHOR',
    rarity: 'ANCHOR',
    cost: 0,
    turns: 0,
    yield: 0,
    vp: 0,
    fact: 'Natural river. Place Water or Nature tiles beside it to keep them healthy.',
  },
  'TER-02': {
    id: 'TER-02',
    name: 'Estuary',
    short: 'Estuary',
    pillar: 'H',
    curve: 'ANCHOR',
    rarity: 'ANCHOR',
    cost: 0,
    turns: 0,
    yield: 0,
    vp: 0,
    fact: 'River mouth meeting the sea. Great anchor for Wetlands and Mangroves.',
  },
  'TER-03': {
    id: 'TER-03',
    name: 'Old Forest',
    short: 'Forest',
    pillar: 'B',
    curve: 'ANCHOR',
    rarity: 'ANCHOR',
    cost: 0,
    turns: 0,
    yield: 0,
    vp: 0,
    fact: 'Existing forest. Connect new Nature tiles to it for Cluster points.',
  },
  'HAZ-01': {
    id: 'HAZ-01',
    name: 'Factory',
    short: 'Factory',
    pillar: 'HAZ',
    curve: 'ANCHOR',
    rarity: 'ANCHOR',
    cost: 0,
    turns: 0,
    yield: 0,
    vp: 0,
    fact: 'Pollutes nearby rivers (-4 pts at game end) unless you place a Wetland or Swale between them.',
  },
  'HAZ-02': {
    id: 'HAZ-02',
    name: 'Damaged Soil',
    short: 'Blight',
    pillar: 'HAZ',
    curve: 'ANCHOR',
    rarity: 'ANCHOR',
    cost: 0,
    turns: 0,
    yield: 0,
    vp: 0,
    fact: 'Dead compacted dirt (-2 pts at game end). Heal it directly by placing a Meadow or Fungi Net on top!',
  },

  // Table B: Common 1-Turn Tiles (6 Rapid Interventions)
  'COM-H1': {
    id: 'COM-H1',
    name: 'Retention Pond',
    short: 'Pond',
    pillar: 'H',
    curve: 'NAT',
    rarity: 'COM',
    cost: 4,
    turns: 1,
    yield: 0,
    vp: 2,
    fact: 'Water tile (2 pts). Connects cleanly to rivers and wetlands for Water cluster bonuses.',
  },
  'COM-H2': {
    id: 'COM-H2',
    name: 'Filter Swale',
    short: 'Swale',
    pillar: 'H',
    curve: 'TEC',
    rarity: 'COM',
    cost: 5,
    floor: 2,
    turns: 1,
    yield: 0,
    vp: 2,
    fact: 'Water drain trench (2 pts). Plugs Factory-to-River Runoff Locks (+4 bonus!).',
  },
  'COM-B1': {
    id: 'COM-B1',
    name: 'Native Meadow',
    short: 'Meadow',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'COM',
    cost: 4,
    turns: 1,
    yield: 0,
    vp: 2,
    remediator: true,
    fact: 'Nature tile (2 pts). Can be placed directly ON TOP of Blight soil to heal it!',
  },
  'COM-B2': {
    id: 'COM-B2',
    name: 'Flower Hedge',
    short: 'Hedge',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'COM',
    cost: 4,
    turns: 1,
    yield: 0,
    vp: 2,
    fact: 'Nature tile (2 pts). Bridges gaps between two Forests or a Factory and Forest (+4 bonus!).',
  },
  'COM-T1': {
    id: 'COM-T1',
    name: 'Soil Sensors',
    short: 'Sensors',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'COM',
    cost: 5,
    floor: 2,
    turns: 1,
    yield: 0,
    vp: 2,
    fact: 'Tech tile (2 pts). Raises your Tech bar to boost your 3-bar Balance Bonus.',
  },
  'COM-T2': {
    id: 'COM-T2',
    name: 'Solar Farm',
    short: 'Solar',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'COM',
    cost: 5,
    floor: 2,
    turns: 1,
    yield: 1,
    vp: 1,
    fact: 'Tech income engine! Earns +1 Cr/turn (+2 Cr/turn when placed next to a green Nature tile!).',
  },

  // Table C: Scarce 2–3 Turn Tiles (6 Heavy Systems)
  'SCA-H1': {
    id: 'SCA-H1',
    name: 'Wetland Filter',
    short: 'Wetland',
    pillar: 'H',
    curve: 'NAT',
    rarity: 'SCA',
    cost: 7,
    turns: 2,
    yield: 1,
    vp: 4,
    fact: 'Heavy Water filter (4 pts, +1 Cr/t). Solves Factory Runoff Locks for +6 bonus pts!',
  },
  'SCA-H2': {
    id: 'SCA-H2',
    name: 'Mangrove Coast',
    short: 'Mangrove',
    pillar: 'H',
    curve: 'NAT',
    rarity: 'SCA',
    cost: 7,
    turns: 3,
    yield: 2,
    vp: 5,
    fact: 'Coastal Water powerhouse (5 pts, +2 Cr/t). Takes 3 turns to grow in Watershed.',
  },
  'SCA-B1': {
    id: 'SCA-B1',
    name: 'Canopy Forest',
    short: 'Canopy',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'SCA',
    cost: 7,
    turns: 2,
    yield: 1,
    vp: 4,
    fact: 'Tall Nature forest (4 pts, +1 Cr/t). Place 1 hex away from another Forest to create a Corridor Lock.',
  },
  'SCA-B2': {
    id: 'SCA-B2',
    name: 'Fungi Network',
    short: 'Fungi',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'SCA',
    cost: 7,
    turns: 3,
    yield: 1,
    vp: 5,
    remediator: true,
    fact: 'Nature soil healer (5 pts, +1 Cr/t). Heals Blight AND solves Forest Corridor Locks (+6 bonus!).',
  },
  'SCA-T1': {
    id: 'SCA-T1',
    name: 'Porous Pavers',
    short: 'Pavers',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'SCA',
    cost: 8,
    floor: 3,
    turns: 2,
    yield: 1,
    vp: 4,
    fact: 'Clean Tech pavement (4 pts, +1 Cr/t). Solves Factory-to-Forest and Sponge locks.',
  },
  'SCA-T2': {
    id: 'SCA-T2',
    name: 'Green Overpass',
    short: 'Overpass',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'SCA',
    cost: 8,
    floor: 3,
    turns: 3,
    yield: 0,
    vp: 5,
    fact: 'Clean Tech wildlife bridge (5 pts). Solves Forest Corridor & Urban Crossing locks (+6 bonus!).',
  },

  // Table D: Researched Advanced Tiles (6 Basin-Tier Innovations, Max-1 Landmark Cap)
  'RES-H1': {
    id: 'RES-H1',
    name: 'Living Seawall',
    short: 'Seawall',
    pillar: 'H',
    curve: 'NAT',
    rarity: 'RES',
    cost: 9,
    turns: 2,
    yield: 2,
    vp: 6,
    researchNode: 'R-H2',
    fact: 'Terraced reef blocks hosting filter-feeding oysters (6 pts, +2 Cr/t). Unique Landmark (max 1/team).',
  },
  'RES-H2': {
    id: 'RES-H2',
    name: 'Aquifer Bank',
    short: 'Aquifer',
    pillar: 'H',
    curve: 'TEC',
    rarity: 'RES',
    cost: 10,
    floor: 5,
    turns: 2,
    yield: 2,
    vp: 5,
    researchNode: 'R-H1',
    fact: 'Underground floodwater bank for drought resilience (5 pts, +2 Cr/t). Unique Landmark (max 1/team).',
  },
  'RES-B1': {
    id: 'RES-B1',
    name: 'Bio-Rem Fungi',
    short: 'BioFungi',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'RES',
    cost: 9,
    turns: 2,
    yield: 1,
    vp: 6,
    remediator: true,
    cancelsAdjHazard: true,
    researchNode: 'R-B1',
    fact: 'Breaks down toxins on Blight AND cancels Runoff on 1 adj. Factory (6 pts, +1 Cr/t). Max 1/team.',
  },
  'RES-B2': {
    id: 'RES-B2',
    name: 'Keystone Reserve',
    short: 'Keystone',
    pillar: 'B',
    curve: 'NAT',
    rarity: 'RES',
    cost: 9,
    turns: 3,
    yield: 1,
    vp: 7,
    researchNode: 'R-B2',
    fact: 'Apex habitat restoring trophic cascades (7 pts, +1 Cr/t). Unique Landmark (max 1/team).',
  },
  'RES-T1': {
    id: 'RES-T1',
    name: 'Carbon Concrete',
    short: 'BioBlock',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'RES',
    cost: 10,
    floor: 5,
    turns: 2,
    yield: 2,
    vp: 6,
    researchNode: 'R-T1',
    fact: 'Mineralized CO2-capturing concrete (6 pts, +2 Cr/t). Unique Landmark (max 1/team).',
  },
  'RES-T2': {
    id: 'RES-T2',
    name: 'Smart Corridor',
    short: 'Corridor',
    pillar: 'T',
    curve: 'TEC',
    rarity: 'RES',
    cost: 10,
    floor: 5,
    turns: 2,
    yield: 1,
    vp: 6,
    universalBridge: true,
    researchNode: 'R-T2',
    fact: 'Universal Bridge! Satisfies ANY lock & bridges all 3 Pillars (6 pts, +1 Cr/t). Max 1/team.',
  },
};

export const KIDS_TILES: Record<TileId, KidsTileLabel> = {
  'TER-01': { name: 'River', short: 'River', fact: 'Clean flowing water! Put blue Water or green Nature tiles next to it.' },
  'TER-02': { name: 'River Mouth', short: 'Sea Mouth', fact: 'Where the river meets the sea! Baby fish grow up here.' },
  'TER-03': { name: 'Big Woods', short: 'Big Woods', fact: 'Old tall trees! Put green Nature tiles next to them to make a cozy animal home.' },
  'HAZ-01': { name: 'Smoky Plant', short: 'Factory', fact: 'Dirty water leaks out (-4 pts)! Put a Clean Marsh or Rain Drain between it and the River.' },
  'HAZ-02': { name: 'Dry Dirt', short: 'Dry Dirt', fact: 'Hard, sad dirt (-2 pts)! Drop Wild Grass or Magic Fungi right on top to heal it!' },
  'COM-H1': { name: 'Water Pond', short: 'Pond', fact: 'Catches heavy rain so the town does not flood! (+2 pts)' },
  'COM-H2': { name: 'Rain Drain', short: 'Drain', fact: 'A grassy ditch that cleans dirty factory water! Plugs Clean Water locks (+4 bonus!).' },
  'COM-B1': { name: 'Wild Grass', short: 'Grass', fact: 'Strong grass roots! Put it right ON TOP of Dry Dirt to heal it! (+2 pts)' },
  'COM-B2': { name: 'Bee Bush', short: 'Bee Bush', fact: 'Flowery bushes that give bees and birds a safe green path! (+2 pts)' },
  'COM-T1': { name: 'Dirt Checker', short: 'Checker', fact: 'Smart sticks that check if plants need water! Raises your Tech bar (+2 pts).' },
  'COM-T2': { name: 'Sun Panels', short: 'Sun Panel', fact: 'Makes clean power and Coins! Earns +2 Coins/turn when touching green Nature!' },
  'SCA-H1': { name: 'Clean Marsh', short: 'Marsh', fact: 'Super sponge! Soaks up dirty factory water and solves Clean Water locks (+6 bonus!).' },
  'SCA-H2': { name: 'Sea Trees', short: 'Sea Trees', fact: 'Strong coast trees whose roots block big ocean waves! Earns +2 Coins/turn.' },
  'SCA-B1': { name: 'Tall Trees', short: 'Trees', fact: 'A big forest for birds and squirrels! (+4 pts, +1 Coin/turn)' },
  'SCA-B2': { name: 'Magic Fungi', short: 'Fungi', fact: 'Underground helpers that heal Dry Dirt and connect forests! (+5 pts)' },
  'SCA-T1': { name: 'Sponge Bricks', short: 'Bricks', fact: 'Special bricks with tiny holes that drink up rainwater! (+4 pts, +1 Coin/turn)' },
  'SCA-T2': { name: 'Animal Bridge', short: 'Bridge', fact: 'A grassy bridge over roads so animals can cross safely! (+5 pts)' },
  'RES-H1': { name: 'Shell Wall', short: 'ShellWall', fact: 'Super wall full of oysters that clean the ocean! (+6 pts, +2 Coins/t, max 1)' },
  'RES-H2': { name: 'Water Bank', short: 'AquaBank', fact: 'Saves extra rain deep underground for dry days! (+5 pts, +2 Coins/t, max 1)' },
  'RES-B1': { name: 'Super Fungi', short: 'BioFungi', fact: 'Heals Dry Dirt AND stops dirty water from 1 nearby Factory! (+6 pts, max 1)' },
  'RES-B2': { name: 'Animal Park', short: 'WildPark', fact: 'Big safe home for otters, turtles, and birds! (+7 pts, +1 Coin/t, max 1)' },
  'RES-T1': { name: 'Air Bricks', short: 'EcoBlock', fact: 'Special stone blocks that trap bad smoke air inside! (+6 pts, +2 Coins/t, max 1)' },
  'RES-T2': { name: 'Super Path', short: 'StarPath', fact: 'A magic smart bridge that fits ANY dark bonus spot! (+6 pts, max 1)' },
};

export const SITE_PLAYABLE: readonly TileId[] = [
  'COM-H1',
  'COM-H2',
  'COM-B1',
  'COM-B2',
  'COM-T1',
  'COM-T2',
  'SCA-H1',
  'SCA-B1',
  'SCA-T1',
];

export const WATER_PLAYABLE: readonly TileId[] = [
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
];

export const RES_TILE_IDS: readonly TileId[] = [
  'RES-H1',
  'RES-H2',
  'RES-B1',
  'RES-B2',
  'RES-T1',
  'RES-T2',
];

export const BASIN_PLAYABLE: readonly TileId[] = [...WATER_PLAYABLE, ...RES_TILE_IDS];

export const MITIGATION_SET: ReadonlySet<TileId> = new Set([
  'COM-H2',
  'SCA-H1',
  'SCA-H2',
  'RES-H1',
  'RES-T1',
  'RES-T2',
]);

export const LOCK_PRI: Record<LockId, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
  L5: 5,
  L6: 6,
  L7: 7,
  L8: 8,
};

export const LOCK_TIER: Record<LockId, number> = {
  L1: 1,
  L2: 1,
  L3: 1,
  L4: 2,
  L5: 2,
  L6: 2,
  L7: 3,
  L8: 3,
};

export const LOCK_PLAIN: Record<LockId, string> = {
  L1: 'Filter Runoff',
  L2: 'Coast Buffer',
  L3: 'Block Toxin',
  L4: 'Tree Bridge',
  L5: 'River Edge',
  L6: 'Safe Crossing',
  L7: 'Sponge Zone',
  L8: 'Tech-Nature',
};

export const KIDS_LOCKS: Record<LockId, string> = {
  L1: 'Clean Water',
  L2: 'Wave Shield',
  L3: 'Stop Mud',
  L4: 'Animal Path',
  L5: 'River Bank',
  L6: 'Safe Bridge',
  L7: 'Rain Sponge',
  L8: 'Smart Nature',
};

export const NAT_DELTA: readonly number[] = [0, 1, 2, 4, 6, 9, 12];
export const TEC_TH: readonly number[] = [0, 1, 2, 4, 7, 11];

export const GRANTS_V2: readonly GrantDef[] = [
  { id: 'PG-01', name: 'Clean River', vp: 12, cr: 4, desc: 'Fill a Runoff Lock with Wetland/Mangrove', tier: 'watershed' },
  { id: 'PG-02', name: 'Coast Shield', vp: 16, cr: 4, desc: '3 connected Wetland/Mangrove by Estuary', tier: 'watershed' },
  { id: 'PG-03', name: 'Forest Link', vp: 12, cr: 4, desc: 'Fill Tree Bridge Lock + 4-tile Nature group', tier: 'watershed' },
  { id: 'PG-04', name: 'Heal Soil', vp: 12, cr: 6, desc: 'Heal both Blight hexes with Meadow/Fungi', tier: 'watershed' },
  { id: 'PG-05', name: 'Sponge City', vp: 12, cr: 4, desc: '2 Pavers/Swales next to Factories', tier: 'watershed' },
  { id: 'PG-06', name: 'Smart Grid', vp: 10, cr: 6, desc: '2 Sensors each touching Nature & Water', tier: 'watershed' },
  { id: 'PG-07', name: '3-Bar Master', vp: 16, cr: 4, desc: 'Reach ≥8 in Water, Nature, AND Tech', tier: 'watershed' },
  { id: 'PG-08', name: 'Safe Crossing', vp: 12, cr: 4, desc: 'Fill Safe Crossing Lock with Overpass', tier: 'watershed' },
];

export const BASIN_GRANTS: readonly GrantDef[] = [
  { id: 'PG-09', name: 'Wood-Wide Web', vp: 12, cr: 4, desc: 'Matured Fungi touching ≥3 other Nature tiles', tier: 'basin' },
  { id: 'PG-10', name: 'Clean Energy', vp: 10, cr: 6, desc: '2 Solar Farms each touching Meadow or Hedge', tier: 'basin' },
  { id: 'PG-11', name: 'Ecotone Master', vp: 16, cr: 4, desc: 'Complete a multi-axis stacked Lock (≥2 axes)', tier: 'basin' },
  { id: 'PG-12', name: 'Apex Charter', vp: 14, cr: 6, desc: 'Have 2 different RES-* tiles matured at once', tier: 'basin' },
];

export const ALL_GRANTS: Record<GrantId, GrantDef> = Object.fromEntries(
  [...GRANTS_V2, ...BASIN_GRANTS].map((g) => [g.id, g]),
) as Record<GrantId, GrantDef>;

export const RESEARCH_NODES: Record<ResearchNodeId, ResearchNodeDef> = {
  'R-H0': {
    id: 'R-H0',
    name: 'Hydrologic Modeling',
    track: 'H',
    row: 1,
    prereqs: [],
    labTurns: 1,
    totalCost: 6,
    costPerTurn: 6,
    reducesTimerOf: 'SCA-H2',
    exclusivityTurns: 0,
    royalty: 0,
    citationBonus: 2,
    effect: 'Mangrove Coast build timer drops 3 → 2 turns',
  },
  'R-B0': {
    id: 'R-B0',
    name: 'Soil Microbiomics',
    track: 'B',
    row: 1,
    prereqs: [],
    labTurns: 1,
    totalCost: 6,
    costPerTurn: 6,
    reducesTimerOf: 'SCA-B2',
    exclusivityTurns: 0,
    royalty: 0,
    citationBonus: 2,
    effect: 'Fungi Network build timer drops 3 → 2 turns',
  },
  'R-T0': {
    id: 'R-T0',
    name: 'Modular Green-Fab',
    track: 'T',
    row: 1,
    prereqs: [],
    labTurns: 1,
    totalCost: 6,
    costPerTurn: 6,
    reducesTimerOf: 'SCA-T2',
    exclusivityTurns: 0,
    royalty: 0,
    citationBonus: 2,
    effect: 'Green Overpass build timer drops 3 → 2 turns',
  },
  'R-H1': {
    id: 'R-H1',
    name: 'Aquifer Recharge',
    track: 'H',
    row: 2,
    prereqs: ['R-H0'],
    labTurns: 1,
    totalCost: 10,
    costPerTurn: 10,
    unlocksTile: 'RES-H2',
    exclusivityTurns: 3,
    royalty: 2,
    citationBonus: 2,
    effect: 'Unlocks RES-H2 Aquifer Bank (10 Cr)',
  },
  'R-B1': {
    id: 'R-B1',
    name: 'Myco-Remediation',
    track: 'B',
    row: 2,
    prereqs: ['R-B0'],
    labTurns: 1,
    totalCost: 10,
    costPerTurn: 10,
    unlocksTile: 'RES-B1',
    exclusivityTurns: 3,
    royalty: 2,
    citationBonus: 2,
    effect: 'Unlocks RES-B1 Bio-Rem Fungi (9 Cr)',
  },
  'R-T1': {
    id: 'R-T1',
    name: 'Mineral Carbonation',
    track: 'T',
    row: 2,
    prereqs: ['R-T0'],
    labTurns: 1,
    totalCost: 10,
    costPerTurn: 10,
    unlocksTile: 'RES-T1',
    exclusivityTurns: 3,
    royalty: 2,
    citationBonus: 2,
    effect: 'Unlocks RES-T1 Carbon Concrete (10 Cr)',
  },
  'R-H2': {
    id: 'R-H2',
    name: 'Bio-Receptive Coasts',
    track: 'H',
    row: 3,
    prereqs: ['R-H1'],
    labTurns: 2,
    totalCost: 14,
    costPerTurn: 7,
    unlocksTile: 'RES-H1',
    exclusivityTurns: 3,
    royalty: 3,
    citationBonus: 2,
    effect: 'Unlocks RES-H1 Living Seawall (9 Cr)',
  },
  'R-B2': {
    id: 'R-B2',
    name: 'Trophic Rewilding',
    track: 'B',
    row: 3,
    prereqs: ['R-B1'],
    labTurns: 2,
    totalCost: 14,
    costPerTurn: 7,
    unlocksTile: 'RES-B2',
    exclusivityTurns: 3,
    royalty: 3,
    citationBonus: 2,
    effect: 'Unlocks RES-B2 Keystone Reserve (9 Cr)',
  },
  'R-T2': {
    id: 'R-T2',
    name: 'Adaptive Eco-Corridors',
    track: 'T',
    row: 3,
    prereqs: ['R-T1', 'R-B0'],
    labTurns: 2,
    totalCost: 14,
    costPerTurn: 7,
    unlocksTile: 'RES-T2',
    exclusivityTurns: 3,
    royalty: 3,
    citationBonus: 2,
    effect: 'Unlocks RES-T2 Smart Corridor [Universal Bridge] (10 Cr)',
  },
};

export const RESEARCH_NODE_ORDER: readonly ResearchNodeId[] = [
  'R-H0',
  'R-B0',
  'R-T0',
  'R-H1',
  'R-B1',
  'R-T1',
  'R-H2',
  'R-B2',
  'R-T2',
];

export const CONTRACTS_V2: Record<ContractId, ContractDef> = {
  'SG-01': {
    id: 'SG-01',
    name: 'Emergency Flood Bond',
    upfrontCr: 8,
    deadlineTurns: 5,
    passVP: 12,
    failVP: 6,
    desc: 'Complete ≥2 L1/L2 Locks (≥1 new after signing)',
  },
  'SG-02': {
    id: 'SG-02',
    name: 'Toxic Brownfield Bailout',
    upfrontCr: 10,
    deadlineTurns: 6,
    passVP: 14,
    failVP: 6,
    desc: '0 unremediated Blight hexes remaining on board',
  },
  'SG-03': {
    id: 'SG-03',
    name: 'Green Corridor Loan',
    upfrontCr: 8,
    deadlineTurns: 5,
    passVP: 12,
    failVP: 6,
    desc: 'Mature ≥1 Overpass or Smart Corridor inside any Lock',
  },
  'SG-04': {
    id: 'SG-04',
    name: 'Deep R&D Innovation Grant',
    upfrontCr: 10,
    deadlineTurns: 5,
    passVP: 14,
    failVP: 6,
    desc: 'Complete any Row 3 Apex Research Node',
  },
  'SG-05': {
    id: 'SG-05',
    name: 'Zero-Runoff Mandate',
    upfrontCr: 12,
    deadlineTurns: 6,
    passVP: 18,
    failVP: 8,
    desc: 'Neutralize all 3 pre-seeded Factory hexes',
  },
  'SG-06': {
    id: 'SG-06',
    name: 'Biodiversity Covenant',
    upfrontCr: 8,
    deadlineTurns: 6,
    passVP: 14,
    failVP: 6,
    desc: 'Biota cluster ≥6 AND min(W,N,T) ≥ 10',
  },
};

export const CONTRACT_IDS: readonly ContractId[] = [
  'SG-01',
  'SG-02',
  'SG-03',
  'SG-04',
  'SG-05',
  'SG-06',
];

export const MODE_CONFIG: Record<GameMode, ModeConfig> = {
  site: {
    mode: 'site',
    tier: 'site',
    label: 'Site (19)',
    radius: 2,
    hexCount: 19,
    maxTurns: 8,
    startCredits: 6,
    medals: [70, 82, 92],
  },
  watershed: {
    mode: 'watershed',
    tier: 'watershed',
    label: 'Watershed (37)',
    radius: 3,
    hexCount: 37,
    maxTurns: 13,
    startCredits: 8,
    medals: [165, 195, 220],
  },
  daily: {
    mode: 'daily',
    tier: 'watershed',
    label: 'Daily Solo',
    radius: 3,
    hexCount: 37,
    maxTurns: 13,
    startCredits: 8,
    medals: [165, 195, 220],
  },
  basin: {
    mode: 'basin',
    tier: 'basin',
    label: 'Basin (61)',
    radius: 4,
    hexCount: 61,
    maxTurns: 26,
    startCredits: 10,
    medals: [300, 355, 400],
  },
};

// =============================================================================
// Dynamic State & Intent Interfaces
// =============================================================================

export interface PlacedTile {
  tid: TileId;
  remaining: number;
  placedTurn: number;
  resolvedLocks: LockId[];
}

export interface LockInfo {
  /** Active lock IDs scored by standard tiles (intersection or priority winner). */
  lids: LockId[];
  /** All lock IDs matching across axes (used by RES-T2 Universal Bridge). */
  allLids: LockId[];
  /** Legal solver tiles (excluding Universal Bridge override). */
  legal: TileId[];
  /** Anchor coordinate pairs backing the active lock(s). */
  axes: readonly (readonly [HexCoord, HexCoord])[];
  /** All anchor coordinate pairs (for Universal Bridge visualization). */
  allAxes: readonly (readonly [HexCoord, HexCoord])[];
  /** True when ≥2 axes match this hex. */
  isMultiAxis: boolean;
}

export interface BoardState {
  tier: BoardTier;
  radius: 2 | 3 | 4;
  hexes: HexCoord[];
  grid: Record<HexKey, PlacedTile>;
  locks: Record<HexKey, LockInfo>;
  remediatedCount: number;
  builtRes: TileId[];
}

export interface MarketSlotState {
  curve: MarketCurve;
  base: number;
  floor?: number;
  stockMax: number;
  s: number;
  q: number;
}

export interface HandTile {
  tid: TileId;
  marketBought: boolean;
}

export type SelectedItem =
  | { source: 'HAND'; idx: number; tid: TileId; cost: 0 }
  | { source: 'MKT'; tid: TileId; cost: number; royaltyTo?: TeamId; royaltyAmount?: number };

export type StagedAction =
  | { type: 'HAND'; idx: number; tid: TileId; k: HexKey; cost: 0; accelerate?: boolean }
  | {
      type: 'BUY';
      tid: TileId;
      k: HexKey;
      cost: number;
      royaltyTo?: TeamId;
      royaltyAmount?: number;
      accelerate?: boolean;
    }
  | { type: 'LIQ'; idx: number; tid: TileId; cost: 0 };

export interface BotMove {
  type: 'HAND' | 'BUY';
  idx?: number;
  tid: TileId;
  k: HexKey;
  cost: number;
  royaltyTo?: TeamId;
  royaltyAmount?: number;
  val: number;
}

export interface TutorTip extends BotMove {
  gain: number;
  reason: string;
}

export interface ScoreBreakdown {
  total: number;
  dBase: number;
  dCluster: number;
  dLocks: number;
  dBalance: number;
  grantVP: number;
  contractBonusVP: number;
  contractPenaltyVP: number;
  pHazard: number;
  sH: number;
  sB: number;
  sT: number;
  locksDone: number;
}

export interface ResearchNodeProgress {
  completedTurn: number | null;
  progress: number; // lab turns completed (0, 1, or 2)
}

export type FirstMoverState = 'A' | 'B' | 'TIE' | null;

export interface ResearchState {
  nodesA: Record<ResearchNodeId, ResearchNodeProgress>;
  nodesB: Record<ResearchNodeId, ResearchNodeProgress>;
  firstMover: Record<ResearchNodeId, FirstMoverState>;
  exclusivityUntil: Record<ResearchNodeId, number | null>;
  stagedA: ResearchNodeId | null;
  stagedB: ResearchNodeId | null;
}

export interface ActiveContract {
  id: ContractId;
  signedTurn: number;
  deadlineTurn: number; // turn at which it expires if still unmet
  baselineL12Count: number;
  upfrontPaid: boolean;
}

export interface CompletedContract {
  id: ContractId;
  turn: number;
  passed: boolean;
  vpDelta: number;
}

export interface ContractsState {
  available: ContractId[];
  activeA: ActiveContract | null;
  activeB: ActiveContract | null;
  freezeUntilA: number; // team cannot earn grants or sign contracts while turn <= freezeUntilA
  freezeUntilB: number;
  historyA: CompletedContract[];
  historyB: CompletedContract[];
  bonusVpA: number;
  penaltyVpA: number;
  bonusVpB: number;
  penaltyVpB: number;
}

export interface TutorialState {
  active: boolean;
  step: 1 | 2 | 3;
  completedStep: boolean;
}

export interface ViewportState {
  zoom: number;
  panX: number;
  panY: number;
}

export interface MaturationPopup {
  id: string;
  k: HexKey;
  text: string;
  color: string;
}

export interface GameState {
  mode: GameMode;
  tier: BoardTier;
  seed: string;
  dailyDate: string | null;
  turn: number;
  maxTurns: number;
  over: boolean;
  scout: boolean;
  kidsMode: boolean;
  rivalDiff: RivalDifficulty;
  primaryLockKey: HexKey | null;
  boardA: BoardState;
  boardB: BoardState;
  bagA: TileId[];
  bagB: TileId[];
  creditsA: number;
  creditsB: number;
  grantVpA: number;
  grantVpB: number;
  handYou: HandTile[];
  handPartner: HandTile[];
  handR1: HandTile[];
  handR2: HandTile[];
  market: Record<string, MarketSlotState>;
  grants: GrantDef[];
  grantDeck: GrantDef[];
  selected: SelectedItem | null;
  focusedLockKey: HexKey | null;
  staged: StagedAction | null;
  partnerGhost: BotMove | null;
  partnerCands: BotMove[];
  partnerPivot: number;
  tutorTip: TutorTip | null;
  research: ResearchState | null;
  contracts: ContractsState | null;
  tutorial: TutorialState;
  lastTurnSummary: string;
  lastMaturationKeys: HexKey[];
  automaLog: string | null;
  turnRngCounter: number;
}

export interface WindowGameSnapshot {
  mode: GameMode;
  tier: BoardTier;
  seed: string;
  dailyDate: string | null;
  turn: number;
  maxTurns: number;
  over: boolean;
  scout: boolean;
  kidsMode: boolean;
  rivalDiff: RivalDifficulty;
  hexCount: number;
  creditsA: number;
  creditsB: number;
  scoreA: ScoreBreakdown;
  scoreB: ScoreBreakdown;
  primaryLockKey: HexKey | null;
  locksCountA: number;
  handCount: number;
  handTiles: TileId[];
  marketSlots: string[];
  grantsCount: number;
  staged: StagedAction | null;
  partnerGhost: BotMove | null;
  tutorTip: TutorTip | null;
  tutorial: TutorialState;
  tourActive: boolean;
  tourIdx: number;
  builtResA: TileId[];
  research: {
    doneA: ResearchNodeId[];
    doneB: ResearchNodeId[];
    stagedA: ResearchNodeId | null;
    exclusivityUntil: Record<ResearchNodeId, number | null>;
    firstMover: Record<ResearchNodeId, FirstMoverState>;
  } | null;
  contracts: {
    activeA: ActiveContract | null;
    activeB: ActiveContract | null;
    available: ContractId[];
    freezeUntilA: number;
    bonusVpA: number;
    penaltyVpA: number;
    historyA: CompletedContract[];
  } | null;
  viewport: ViewportState;
  lastTurnSummary: string;
}

declare global {
  interface Window {
    game?: Readonly<WindowGameSnapshot>;
  }
}
