import {
  CONTRACTS_V2,
  KIDS_LOCKS,
  KIDS_TILES,
  LOCK_PLAIN,
  RESEARCH_NODES,
  TILES,
  type ContractId,
  type LockId,
  type PlayablePillar,
  type ResearchNodeId,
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

const KIDS_RESEARCH_TRACKS: Record<PlayablePillar, string> = {
  H: 'Water Lab',
  B: 'Nature Lab',
  T: 'Clean Tech Lab',
};

const STD_RESEARCH_TRACKS: Record<PlayablePillar, string> = {
  H: 'Hydrology',
  B: 'Biota',
  T: 'Green Tech',
};

const KIDS_RESEARCH_NAMES: Record<ResearchNodeId, string> = {
  'R-H0': 'Water Maps',
  'R-B0': 'Soil Helpers',
  'R-T0': 'Fast Eco-Build',
  'R-H1': 'Rain Vault',
  'R-B1': 'Clean-Up Fungi',
  'R-T1': 'Smoke-Eating Stone',
  'R-H2': 'Oyster Wall',
  'R-B2': 'Wild Animal Park',
  'R-T2': 'Magic Animal Path',
};

const KIDS_RESEARCH_EFFECTS: Record<ResearchNodeId, string> = {
  'R-H0': 'Sea Trees grow faster (3 → 2 turns)',
  'R-B0': 'Magic Fungi grow faster (3 → 2 turns)',
  'R-T0': 'Animal Bridge builds faster (3 → 2 turns)',
  'R-H1': 'Unlocks Water Bank (10 Coins)',
  'R-B1': 'Unlocks Super Fungi (9 Coins)',
  'R-T1': 'Unlocks Air Bricks (10 Coins)',
  'R-H2': 'Unlocks Shell Wall (9 Coins)',
  'R-B2': 'Unlocks Animal Park (9 Coins)',
  'R-T2': 'Unlocks Super Path — fits ANY bonus spot! (10 Coins)',
};

const KIDS_CONTRACT_NAMES: Record<ContractId, string> = {
  'SG-01': 'Stop the Floods',
  'SG-02': 'Heal All Dry Dirt',
  'SG-03': 'Build a Safe Bridge',
  'SG-04': 'Big Science Discovery',
  'SG-05': 'Clean Every Factory',
  'SG-06': 'Big Nature Park',
};

const KIDS_CONTRACT_DESCS: Record<ContractId, string> = {
  'SG-01': 'Fill 2 Clean Water or Wave Shield spots (at least 1 new)',
  'SG-02': 'Heal every orange Dry Dirt spot on the map',
  'SG-03': 'Finish 1 Animal Bridge or Super Path in a dark bonus spot',
  'SG-04': 'Finish any bottom-row (Tier 3) Science Lab project',
  'SG-05': 'Stop dirty water from all 3 Smoky Factories',
  'SG-06': 'Make a 6-tile Nature group AND reach 10 on all 3 bars',
};

export function rTrackLabel(track: PlayablePillar, kidsMode: boolean): string {
  return kidsMode ? KIDS_RESEARCH_TRACKS[track] : STD_RESEARCH_TRACKS[track];
}

export function rName(id: ResearchNodeId, kidsMode: boolean): string {
  return kidsMode ? KIDS_RESEARCH_NAMES[id] : RESEARCH_NODES[id].name;
}

export function rEffect(id: ResearchNodeId, kidsMode: boolean): string {
  return kidsMode ? KIDS_RESEARCH_EFFECTS[id] : RESEARCH_NODES[id].effect;
}

export function rPrereqList(prereqs: readonly ResearchNodeId[], kidsMode: boolean): string {
  return kidsMode ? prereqs.map((id) => rName(id, true)).join(' + ') : prereqs.join(' + ');
}

export function rReasonLabel(
  reason: string | undefined,
  prereqs: readonly ResearchNodeId[],
  kidsMode: boolean,
): string {
  if (!kidsMode) return reason ?? 'Locked';
  if (!reason) return 'Locked';
  if (reason === 'Already completed') return 'Done!';
  if (reason.startsWith('Requires')) {
    return prereqs.length > 0 ? 'Learn earlier step' : 'Locked';
  }
  const needMatch = reason.match(/Needs (\d+) Cr/);
  if (needMatch) return `Need ${needMatch[1]} Coins`;
  return 'Locked';
}

export function cName(id: ContractId, kidsMode: boolean): string {
  return kidsMode ? KIDS_CONTRACT_NAMES[id] : CONTRACTS_V2[id].name;
}

export function cDesc(id: ContractId, kidsMode: boolean): string {
  return kidsMode ? KIDS_CONTRACT_DESCS[id] : CONTRACTS_V2[id].desc;
}

export function cProgressLabel(id: ContractId, rawProgress: string, kidsMode: boolean): string {
  if (!kidsMode) return rawProgress;
  if (id === 'SG-01') return rawProgress.replace('L1/L2', 'Water spots');
  if (id === 'SG-02') return rawProgress.replace('Blight left', 'Dry Dirt left');
  if (id === 'SG-03') return rawProgress.replace('Locked Corridor', 'Bonus Bridge');
  if (id === 'SG-04') {
    if (rawProgress === 'Row 3 done') return 'Top Science Project done';
    return rawProgress.replace('Row 3 Node', 'Top Science Project');
  }
  if (id === 'SG-05') return rawProgress.replace('unbuffered Factory', 'Smoky Factories left');
  if (id === 'SG-06') {
    return rawProgress.replace('Bio ', 'Nature Group ').replace('Min ', 'Lowest Bar ');
  }
  return rawProgress;
}
