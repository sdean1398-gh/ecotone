import {
  CONTRACTS_V2,
  KIDS_LOCKS,
  KIDS_TILES,
  LOCK_PLAIN,
  MITIGATION_SET,
  PILLAR_NAME,
  RESEARCH_NODE_ORDER,
  RESEARCH_NODES,
  RES_TILE_IDS,
  TILES,
  type ActiveContract,
  type BoardState,
  type BotMove,
  type ContractId,
  type GameState,
  type HandTile,
  type HexKey,
  type MarketSlotState,
  type ResearchNodeId,
  type ResearchState,
  type RivalDifficulty,
  type TeamId,
  type TileId,
  type TutorTip,
} from '../contracts';
import { cloneBoard, placeTile } from './board';
import { canSignContract } from './contractsEngine';
import { hexDist, keyOf, neighborsOf, parseKey } from './hex';
import { legalHexesFor, lockBonus } from './locks';
import { getMarketPrice } from './market';
import { canResearchNode, effectiveBuildTurns, getResTileAccess } from './research';
import type { SeededRng } from './rng';
import { scoreBoard } from './scoring';

export interface RankMoveOptions {
  board: BoardState;
  hand: readonly HandTile[];
  market: Record<string, MarketSlotState>;
  availCr: number;
  excludedHexes: ReadonlySet<HexKey>;
  turn: number;
  maxTurns: number;
  grantVP: number;
  research?: ResearchState | null;
  team?: TeamId;
  activeContract?: ActiveContract | null;
  extraBuiltRes?: readonly TileId[];
}

export function rankBotMoves(opts: RankMoveOptions): BotMove[] {
  const {
    board,
    hand,
    market,
    availCr,
    excludedHexes,
    turn,
    maxTurns,
    grantVP,
    research = null,
    team = 'A',
    activeContract = null,
    extraBuiltRes = [],
  } = opts;

  const hexSet = new Set(board.hexes.map(([q, r]) => keyOf(q, r)));
  const sc = scoreBoard(board, grantVP, false);
  const minP = Math.min(sc.sH, sc.sB, sc.sT);
  const waters = Object.entries(board.grid)
    .filter(([, p]) => p.tid === 'TER-01' || p.tid === 'TER-02')
    .map(([k]) => parseKey(k));
  const urbs = Object.entries(board.grid)
    .filter(([, p]) => p.tid === 'HAZ-01')
    .map(([k]) => parseKey(k));

  const scoreTileAt = (tid: TileId, k: HexKey, cost: number): number => {
    const td = TILES[tid];
    const bt = effectiveBuildTurns(board.tier, tid, research, team, false);
    if (bt > maxTurns - turn + 1) return -999;

    let v = td.vp - cost * 0.72;
    const [q, r] = parseKey(k);
    const ns = neighborsOf(q, r, hexSet);
    const lock = board.locks[k];
    const syn =
      !!lock ||
      !!td.universalBridge ||
      ns.some(([, , nk]) => {
        const np = board.grid[nk];
        return (
          np &&
          (TILES[np.tid].pillar === td.pillar ||
            np.tid.startsWith('TER-') ||
            TILES[np.tid].universalBridge)
        );
      });
    if (!syn) v -= td.vp * 0.8;

    const sameP = ns.filter(
      ([, , nk]) =>
        board.grid[nk] &&
        TILES[board.grid[nk].tid].pillar === td.pillar &&
        TILES[board.grid[nk].tid].rarity !== 'ANCHOR',
    ).length;
    v += sameP * 1.8;

    if (lock) {
      const lids = td.universalBridge ? lock.allLids : lock.lids;
      v += Math.min(12, lids.reduce((s, l) => s + lockBonus(l, tid), 0)) * 1.45;
    }

    if (board.grid[k]?.tid === 'HAZ-02') v += 5.0;

    if (
      MITIGATION_SET.has(tid) &&
      urbs.some((u) => hexDist([q, r], u) === 1) &&
      waters.some((w) => hexDist([q, r], w) <= 1)
    ) {
      v += 6.2;
    }

    if (td.cancelsAdjHazard && urbs.some((u) => hexDist([q, r], u) === 1)) {
      v += 5.5;
    }

    const pScore = td.pillar === 'H' ? sc.sH : td.pillar === 'B' ? sc.sB : sc.sT;
    if (pScore === minP) v += td.vp * 1.35;
    if (turn <= Math.min(6, Math.floor(maxTurns * 0.5)) && td.yield > 0) v += td.yield * 1.6;

    // Active Basin Strings-Attached Contract priority boosts
    if (activeContract) {
      if (activeContract.id === 'SG-01' && lock?.allLids.some((l) => l === 'L1' || l === 'L2')) {
        v += 5.0;
      } else if (activeContract.id === 'SG-02' && board.grid[k]?.tid === 'HAZ-02') {
        v += 6.5;
      } else if (
        activeContract.id === 'SG-03' &&
        lock &&
        (tid === 'SCA-T2' || tid === 'RES-T2')
      ) {
        v += 8.0;
      } else if (
        activeContract.id === 'SG-05' &&
        MITIGATION_SET.has(tid) &&
        urbs.some((u) => hexDist([q, r], u) === 1) &&
        waters.some((w) => hexDist([q, r], w) <= 1)
      ) {
        v += 6.0;
      } else if (activeContract.id === 'SG-06' && td.pillar === 'B') {
        v += 2.6;
      }
    }

    return v;
  };

  const cands: BotMove[] = [];

  hand.forEach((ht, idx) => {
    for (const k of legalHexesFor(board, ht.tid, excludedHexes)) {
      cands.push({ type: 'HAND', idx, tid: ht.tid, k, cost: 0, val: scoreTileAt(ht.tid, k, 0) });
    }
  });

  for (const mtid of Object.keys(market) as TileId[]) {
    const pr = getMarketPrice(market, mtid);
    if (pr <= availCr) {
      for (const k of legalHexesFor(board, mtid, excludedHexes)) {
        cands.push({ type: 'BUY', tid: mtid, k, cost: pr, val: scoreTileAt(mtid, k, pr) });
      }
    }
  }

  // Basin unlocked/open-licensed RES-* tiles (respecting 3-turn exclusivity & max-1 Landmark cap)
  if (board.tier === 'basin' && research) {
    const combinedBuiltRes = extraBuiltRes.length
      ? [...board.builtRes, ...extraBuiltRes]
      : board.builtRes;
    for (const rtid of RES_TILE_IDS) {
      const access = getResTileAccess(research, team, rtid, turn, combinedBuiltRes);
      if (!access.available || access.totalCost > availCr) continue;
      for (const k of legalHexesFor(board, rtid, excludedHexes)) {
        cands.push({
          type: 'BUY',
          tid: rtid,
          k,
          cost: access.totalCost,
          royaltyTo: access.royaltyTo ?? undefined,
          royaltyAmount: access.royaltyAmount > 0 ? access.royaltyAmount : undefined,
          val: scoreTileAt(rtid, k, access.totalCost),
        });
      }
    }
  }

  cands.sort((a, b) => b.val - a.val);
  const uniq: BotMove[] = [];
  const seen = new Set<string>();
  for (const c of cands) {
    const sig = `${c.tid}@${c.k}`;
    if (!seen.has(sig) && c.val > -500) {
      seen.add(sig);
      uniq.push(c);
    }
    if (uniq.length >= 6) break;
  }
  return uniq;
}

export function pickRivalMove(
  opts: RankMoveOptions,
  diff: RivalDifficulty,
  rng: SeededRng,
): BotMove | null {
  if (diff === 'hard') {
    return rankBotMoves(opts)[0] ?? null;
  }
  const shopProb = diff === 'easy' ? 0.25 : 0.6;
  const effCr = rng.next() < shopProb ? opts.availCr : -1;
  const cands = rankBotMoves({ ...opts, availCr: effCr });
  if (!cands.length) return null;
  const noise = diff === 'easy' ? 4.2 : 1.8;
  const jittered = cands.map((c) => ({
    ...c,
    jv: c.val + (rng.next() - 0.5) * 2 * noise,
  }));
  jittered.sort((a, b) => b.jv - a.jv);
  const poolK = diff === 'easy' ? Math.min(3, jittered.length) : Math.min(2, jittered.length);
  return jittered[rng.int(poolK)];
}

export function pickBotResearch(
  research: ResearchState,
  team: TeamId,
  availCr: number,
  turn: number,
  maxTurns: number,
  activeContract: ActiveContract | null,
  diff: RivalDifficulty,
  rng: SeededRng,
): ResearchNodeId | null {
  if (turn >= maxTurns - 2) return null;
  if (diff === 'easy' && rng.next() > 0.35) return null;
  if (diff === 'med' && rng.next() > 0.7) return null;

  // Prefer keeping enough cash for a tile purchase too
  const budget = Math.max(0, availCr - (diff === 'hard' ? 4 : 6));
  const options = RESEARCH_NODE_ORDER.filter((id) => canResearchNode(research, team, id, budget).ok);
  if (!options.length) return null;

  if (activeContract?.id === 'SG-04') {
    const row3 = options.find((id) => RESEARCH_NODES[id].row === 3);
    if (row3) return row3;
    const row2 = options.find((id) => RESEARCH_NODES[id].row === 2);
    if (row2) return row2;
  }

  // Prefer already-in-progress Row 3 nodes first, then higher rows
  options.sort((a, b) => {
    const map = team === 'A' ? research.nodesA : research.nodesB;
    const progDiff = map[b].progress - map[a].progress;
    if (progDiff !== 0) return progDiff;
    return RESEARCH_NODES[b].row - RESEARCH_NODES[a].row;
  });

  return options[0];
}

export function pickBotContract(state: GameState, team: TeamId, rng: SeededRng): ContractId | null {
  if (!state.contracts || state.turn > state.maxTurns - 6) return null;
  const prob = state.rivalDiff === 'easy' ? 0.1 : state.rivalDiff === 'med' ? 0.25 : 0.4;
  if (rng.next() > prob) return null;
  const board = team === 'A' ? state.boardA : state.boardB;
  const cands = state.contracts.available.filter((cid) => {
    if (!canSignContract(state.contracts!, team, cid, state.turn).ok) return false;
    if (cid === 'SG-02' && !Object.values(board.grid).some((p) => p.tid === 'HAZ-02')) return false;
    return state.turn + CONTRACTS_V2[cid].deadlineTurns <= state.maxTurns;
  });
  return cands.length ? rng.pick(cands) : null;
}

export function computePartnerGhost(state: GameState, pivotIdx = 0): {
  partnerGhost: BotMove | null;
  partnerCands: BotMove[];
  partnerPivot: number;
} {
  if (state.over || state.tutorial.active) {
    return { partnerGhost: null, partnerCands: [], partnerPivot: 0 };
  }

  const excl = new Set<HexKey>();
  let userSpend = 0;
  if (state.staged && 'k' in state.staged) excl.add(state.staged.k);
  if (state.turn === 1 && !state.staged && state.tier === 'site' && state.primaryLockKey) {
    excl.add(state.primaryLockKey);
  }
  if (state.staged && state.staged.type === 'BUY') {
    userSpend = state.staged.cost + (state.staged.accelerate ? 3 : 0);
  }
  if (state.research?.stagedA) {
    userSpend += RESEARCH_NODES[state.research.stagedA].costPerTurn;
  }

  const extraBuiltRes: TileId[] = [];
  if (state.staged && state.staged.type === 'BUY' && TILES[state.staged.tid].rarity === 'RES') {
    extraBuiltRes.push(state.staged.tid);
  }
  const availCr = state.creditsA + 1 - userSpend;
  const cands = rankBotMoves({
    board: state.boardA,
    hand: state.handPartner,
    market: state.market,
    availCr,
    excludedHexes: excl,
    turn: state.turn,
    maxTurns: state.maxTurns,
    grantVP: state.grantVpA,
    research: state.research,
    team: 'A',
    activeContract: state.contracts?.activeA ?? null,
    extraBuiltRes,
  });

  if (!cands.length) {
    return { partnerGhost: null, partnerCands: [], partnerPivot: 0 };
  }
  const idx = ((pivotIdx % cands.length) + cands.length) % cands.length;
  return { partnerGhost: cands[idx], partnerCands: cands, partnerPivot: idx };
}

export function computeTutorTip(state: GameState): TutorTip | null {
  if (state.over || state.scout) return null;
  const labSpend = state.research?.stagedA ? RESEARCH_NODES[state.research.stagedA].costPerTurn : 0;
  const availCr = state.creditsA + 1 - labSpend;
  const cands = rankBotMoves({
    board: state.boardA,
    hand: state.handYou,
    market: state.market,
    availCr,
    excludedHexes: new Set(),
    turn: state.turn,
    maxTurns: state.maxTurns,
    grantVP: state.grantVpA,
    research: state.research,
    team: 'A',
    activeContract: state.contracts?.activeA ?? null,
  });

  if (!cands.length) return null;
  const best = cands[0];
  const sim = cloneBoard(state.boardA);
  const before = scoreBoard(sim, state.grantVpA, false);
  const hadBlight = sim.grid[best.k]?.tid === 'HAZ-02';
  const lockLabels = sim.locks[best.k]
    ? (state.kidsMode ? KIDS_LOCKS : LOCK_PLAIN)[sim.locks[best.k].lids[0]]
    : null;

  placeTile(sim, best.k, best.tid, state.turn, 0);
  const after = scoreBoard(sim, state.grantVpA, false);

  const dBase = after.dBase - before.dBase;
  const dClus = after.dCluster - before.dCluster;
  const dLock = after.dLocks - before.dLocks;
  const dBal = after.dBalance - before.dBalance;
  const gain = dBase + dClus + dLock + dBal;

  const tName = state.kidsMode ? KIDS_TILES[best.tid].name : TILES[best.tid].name;
  const curUnit = state.kidsMode ? 'Coins' : 'Cr';
  const ptUnit = state.kidsMode ? 'Pts' : 'VP';

  const why: string[] = [];
  if (lockLabels) why.push(`solves ${lockLabels} (+${dLock} Lock)`);
  if (hadBlight) why.push('heals Blight (avoids −2 penalty)');
  if (dClus > 0) why.push(`grows a Cluster (+${dClus})`);
  if (dBal > 0) why.push(`raises your lowest bar (+${dBal} Balance)`);
  if (!why.length) {
    why.push(`adds +${dBase} connected ${PILLAR_NAME[TILES[best.tid].pillar]} ${ptUnit}`);
  }

  const src =
    best.type === 'BUY'
      ? `Buy ${tName} (${best.cost} ${curUnit})`
      : `Place ${tName} from hand`;

  return {
    ...best,
    gain,
    reason: `${src} on the gold TIP spot — ${why.join(', ')}.`,
  };
}
