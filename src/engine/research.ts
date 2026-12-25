import {
  RESEARCH_NODE_ORDER,
  RESEARCH_NODES,
  RES_TILE_IDS,
  TILES,
  type BoardTier,
  type ResearchNodeId,
  type ResearchNodeProgress,
  type ResearchState,
  type TeamId,
  type TileId,
} from '../contracts';

export function initResearchState(): ResearchState {
  const emptyProgress = (): Record<ResearchNodeId, ResearchNodeProgress> =>
    Object.fromEntries(
      RESEARCH_NODE_ORDER.map((id) => [id, { completedTurn: null, progress: 0 }]),
    ) as Record<ResearchNodeId, ResearchNodeProgress>;

  return {
    nodesA: emptyProgress(),
    nodesB: emptyProgress(),
    firstMover: Object.fromEntries(RESEARCH_NODE_ORDER.map((id) => [id, null])) as Record<
      ResearchNodeId,
      'A' | 'B' | 'TIE' | null
    >,
    exclusivityUntil: Object.fromEntries(RESEARCH_NODE_ORDER.map((id) => [id, null])) as Record<
      ResearchNodeId,
      number | null
    >,
    stagedA: null,
    stagedB: null,
  };
}

export function cloneResearchState(r: ResearchState): ResearchState {
  const cloneMap = (m: Record<ResearchNodeId, ResearchNodeProgress>) =>
    Object.fromEntries(
      RESEARCH_NODE_ORDER.map((id) => [id, { ...m[id] }]),
    ) as Record<ResearchNodeId, ResearchNodeProgress>;

  return {
    nodesA: cloneMap(r.nodesA),
    nodesB: cloneMap(r.nodesB),
    firstMover: { ...r.firstMover },
    exclusivityUntil: { ...r.exclusivityUntil },
    stagedA: r.stagedA,
    stagedB: r.stagedB,
  };
}

export function isNodeCompleted(research: ResearchState, team: TeamId, nodeId: ResearchNodeId): boolean {
  const map = team === 'A' ? research.nodesA : research.nodesB;
  return map[nodeId].completedTurn !== null;
}

export function canResearchNode(
  research: ResearchState,
  team: TeamId,
  nodeId: ResearchNodeId,
  availCredits: number,
): { ok: boolean; reason?: string } {
  const def = RESEARCH_NODES[nodeId];
  const map = team === 'A' ? research.nodesA : research.nodesB;
  if (map[nodeId].completedTurn !== null) {
    return { ok: false, reason: 'Already completed' };
  }
  const missing = def.prereqs.filter((p) => map[p].completedTurn === null);
  if (missing.length > 0) {
    return { ok: false, reason: `Requires ${missing.join(' + ')}` };
  }
  if (availCredits < def.costPerTurn) {
    return { ok: false, reason: `Needs ${def.costPerTurn} Cr` };
  }
  return { ok: true };
}

export interface ResTileAccess {
  available: boolean;
  reason: 'LOCKED' | 'EXCLUSIVE' | 'LANDMARK_CAP' | 'OK';
  royaltyTo: TeamId | null;
  royaltyAmount: number;
  exclusiveTurnsLeft: number;
  baseCost: number;
  totalCost: number;
}

/**
 * Computes whether a team can purchase/place a RES-* tile on `currentTurn`.
 * Rules (Spec 3.1):
 * - Max-1 Unique Landmark cap per specific RES-* innovation per team.
 * - First-Mover Exclusivity is 3 turns (T+1 through T+3).
 * - From T+4 onward, rivals may buy via Open Licensing + Royalty Surcharge (+2 / +3 Cr).
 * - Same-turn ties ('TIE') grant mutual baseline access with 0 royalty.
 */
export function getResTileAccess(
  research: ResearchState | null,
  team: TeamId,
  tid: TileId,
  currentTurn: number,
  builtRes: readonly TileId[],
): ResTileAccess {
  const td = TILES[tid];
  const baseCost = td.cost;
  if (!research || td.rarity !== 'RES' || !td.researchNode) {
    return {
      available: false,
      reason: 'LOCKED',
      royaltyTo: null,
      royaltyAmount: 0,
      exclusiveTurnsLeft: 0,
      baseCost,
      totalCost: baseCost,
    };
  }

  if (builtRes.includes(tid)) {
    return {
      available: false,
      reason: 'LANDMARK_CAP',
      royaltyTo: null,
      royaltyAmount: 0,
      exclusiveTurnsLeft: 0,
      baseCost,
      totalCost: baseCost,
    };
  }

  const nodeId = td.researchNode;
  const def = RESEARCH_NODES[nodeId];
  const ownDone = isNodeCompleted(research, team, nodeId);
  if (ownDone) {
    return {
      available: true,
      reason: 'OK',
      royaltyTo: null,
      royaltyAmount: 0,
      exclusiveTurnsLeft: 0,
      baseCost,
      totalCost: baseCost,
    };
  }

  const other: TeamId = team === 'A' ? 'B' : 'A';
  const otherDone = isNodeCompleted(research, other, nodeId);
  if (!otherDone) {
    return {
      available: false,
      reason: 'LOCKED',
      royaltyTo: null,
      royaltyAmount: 0,
      exclusiveTurnsLeft: 0,
      baseCost,
      totalCost: baseCost,
    };
  }

  const fm = research.firstMover[nodeId];
  if (fm === 'TIE') {
    return {
      available: true,
      reason: 'OK',
      royaltyTo: null,
      royaltyAmount: 0,
      exclusiveTurnsLeft: 0,
      baseCost,
      totalCost: baseCost,
    };
  }

  const exclUntil = research.exclusivityUntil[nodeId];
  if (exclUntil !== null && currentTurn <= exclUntil) {
    return {
      available: false,
      reason: 'EXCLUSIVE',
      royaltyTo: other,
      royaltyAmount: def.royalty,
      exclusiveTurnsLeft: exclUntil - currentTurn + 1,
      baseCost,
      totalCost: baseCost,
    };
  }

  // Open licensing window (T+4 onward): rival pays Royalty directly to First-Mover
  return {
    available: true,
    reason: 'OK',
    royaltyTo: other,
    royaltyAmount: def.royalty,
    exclusiveTurnsLeft: 0,
    baseCost,
    totalCost: baseCost + def.royalty,
  };
}

export function effectiveBuildTurns(
  tier: BoardTier,
  tid: TileId,
  research: ResearchState | null,
  team: TeamId,
  accelerate = false,
): number {
  if (tier === 'site') return 1;
  let bt = TILES[tid].turns;
  if (research) {
    const map = team === 'A' ? research.nodesA : research.nodesB;
    if (tid === 'SCA-H2' && map['R-H0'].completedTurn !== null) bt = 2;
    if (tid === 'SCA-B2' && map['R-B0'].completedTurn !== null) bt = 2;
    if (tid === 'SCA-T2' && map['R-T0'].completedTurn !== null) bt = 2;
  }
  if (accelerate && bt === 3) bt = 2;
  return bt;
}

export interface ResearchStepResult {
  creditsDeltaA: number;
  creditsDeltaB: number;
  notesA: string[];
}

export function resolveResearchStep(
  research: ResearchState,
  turn: number,
  creditsA: number,
  creditsB: number,
): ResearchStepResult {
  let creditsDeltaA = 0;
  let creditsDeltaB = 0;
  const notesA: string[] = [];

  const completedThisTurnA: ResearchNodeId[] = [];
  const completedThisTurnB: ResearchNodeId[] = [];

  const advance = (team: TeamId, nodeId: ResearchNodeId | null, avail: number) => {
    if (!nodeId) return;
    const check = canResearchNode(research, team, nodeId, avail);
    if (!check.ok) return;
    const def = RESEARCH_NODES[nodeId];
    const map = team === 'A' ? research.nodesA : research.nodesB;
    map[nodeId].progress += 1;
    if (team === 'A') creditsDeltaA -= def.costPerTurn;
    else creditsDeltaB -= def.costPerTurn;

    if (map[nodeId].progress >= def.labTurns) {
      map[nodeId].completedTurn = turn;
      if (team === 'A') {
        completedThisTurnA.push(nodeId);
        notesA.push(`Lab done: ${def.name}`);
      } else {
        completedThisTurnB.push(nodeId);
      }
    } else if (team === 'A') {
      notesA.push(`Lab ${map[nodeId].progress}/${def.labTurns}: ${def.name}`);
    }
  };

  advance('A', research.stagedA, creditsA);
  advance('B', research.stagedB, creditsB);

  const allCompleted = new Set<ResearchNodeId>([...completedThisTurnA, ...completedThisTurnB]);
  for (const nodeId of allCompleted) {
    const def = RESEARCH_NODES[nodeId];
    const aDone = completedThisTurnA.includes(nodeId);
    const bDone = completedThisTurnB.includes(nodeId);
    const existingFm = research.firstMover[nodeId];

    if (existingFm === null) {
      if (aDone && bDone) {
        research.firstMover[nodeId] = 'TIE';
        research.exclusivityUntil[nodeId] = null; // Mutual baseline access, 0 royalty
      } else if (aDone) {
        research.firstMover[nodeId] = 'A';
        research.exclusivityUntil[nodeId] = def.exclusivityTurns > 0 ? turn + def.exclusivityTurns : null;
        if (def.row === 1) {
          creditsDeltaA += def.citationBonus;
          notesA.push(`+${def.citationBonus} Cr Citation`);
        }
      } else if (bDone) {
        research.firstMover[nodeId] = 'B';
        research.exclusivityUntil[nodeId] = def.exclusivityTurns > 0 ? turn + def.exclusivityTurns : null;
        if (def.row === 1) creditsDeltaB += def.citationBonus;
      }
    } else {
      // Later researcher waives royalties and earns one-time +2 Cr Citation Bonus
      if (aDone) {
        creditsDeltaA += def.citationBonus;
        notesA.push(`+${def.citationBonus} Cr Citation`);
      }
      if (bDone) creditsDeltaB += def.citationBonus;
    }
  }

  research.stagedA = null;
  research.stagedB = null;
  return { creditsDeltaA, creditsDeltaB, notesA };
}

export function getUnlockedResTilesForTeam(
  research: ResearchState | null,
  team: TeamId,
  currentTurn: number,
  builtRes: readonly TileId[],
): { tid: TileId; access: ResTileAccess }[] {
  return RES_TILE_IDS.map((tid) => ({
    tid,
    access: getResTileAccess(research, team, tid, currentTurn, builtRes),
  }));
}

export function hasCompletedRow3Node(research: ResearchState | null, team: TeamId): boolean {
  if (!research) return false;
  const map = team === 'A' ? research.nodesA : research.nodesB;
  return (
    map['R-H2'].completedTurn !== null ||
    map['R-B2'].completedTurn !== null ||
    map['R-T2'].completedTurn !== null
  );
}
