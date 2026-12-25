import {
  BASIN_GRANTS,
  GRANTS_V2,
  MODE_CONFIG,
  RESEARCH_NODES,
  TILES,
  type GameMode,
  type GameState,
  type GrantDef,
  type HexKey,
  type ResearchNodeId,
  type RivalDifficulty,
  type TileId,
} from '../contracts';
import { computePartnerGhost, pickBotContract, pickBotResearch, pickRivalMove } from './ai';
import { cloneBoard, createBoard, placeTile, refreshBoardLocks, tickBoard } from './board';
import { cloneContractsState, initContractsState, resolveContractsStep, signContract } from './contractsEngine';
import { generateMirroredMap } from './mapGen';
import { drawToFour, initMarket, makeBag, runDailyMarketAutoma, updateMarketAfterBuys } from './market';
import { cloneResearchState, effectiveBuildTurns, initResearchState, resolveResearchStep } from './research';
import { createRng, getTodayDateString, makeRandomSeed } from './rng';
import { calcStewardshipNet, checkGrant, grossBoardIncome, liquidationValue, scoreBoard } from './scoring';

export interface NewGameOptions {
  seed?: string;
  dailyDate?: string;
  kidsMode?: boolean;
  rivalDiff?: RivalDifficulty;
}

export function createNewGame(mode: GameMode, opts: NewGameOptions = {}): GameState {
  const cfg = MODE_CONFIG[mode];
  const dailyDate = mode === 'daily' ? opts.dailyDate ?? getTodayDateString() : null;
  const seed = mode === 'daily' ? dailyDate! : opts.seed ?? makeRandomSeed();
  const rng = createRng(seed);

  const bagA = makeBag(cfg.tier, rng);
  const bagB = [...bagA];
  const fresh = generateMirroredMap(cfg.tier, seed);

  let grantPool: GrantDef[] = [];
  if (cfg.tier === 'watershed') {
    grantPool = rng.shuffle([...GRANTS_V2]);
  } else if (cfg.tier === 'basin') {
    grantPool = rng.shuffle([...GRANTS_V2, ...BASIN_GRANTS]);
  }

  const state: GameState = {
    mode,
    tier: cfg.tier,
    seed,
    dailyDate,
    turn: 1,
    maxTurns: cfg.maxTurns,
    over: false,
    scout: false,
    kidsMode: opts.kidsMode ?? false,
    rivalDiff: opts.rivalDiff ?? 'easy',
    primaryLockKey: fresh.primaryLockKey,
    boardA: createBoard(cfg.tier, fresh.seedMap),
    boardB: createBoard(cfg.tier, fresh.seedMap),
    bagA,
    bagB,
    creditsA: cfg.startCredits,
    creditsB: cfg.startCredits,
    grantVpA: 0,
    grantVpB: 0,
    handYou: [],
    handPartner: [],
    handR1: [],
    handR2: [],
    market: initMarket(cfg.tier),
    grants: grantPool.slice(0, 3),
    grantDeck: grantPool.slice(3),
    selected: null,
    focusedLockKey: null,
    staged: null,
    partnerGhost: null,
    partnerCands: [],
    partnerPivot: 0,
    tutorTip: null,
    research: cfg.tier === 'basin' ? initResearchState() : null,
    contracts: cfg.tier === 'basin' ? initContractsState(rng) : null,
    tutorial: { active: false, step: 1, completedStep: false },
    lastTurnSummary:
      'Points come from: Placed Tiles + Matching Clusters + Resolved Locks + Even Water/Nature/Tech bars.',
    lastMaturationKeys: [],
    automaLog: null,
    turnRngCounter: 1,
  };

  drawToFour(state.handYou, state.bagA, cfg.tier, 1, cfg.maxTurns, rng);
  drawToFour(state.handPartner, state.bagA, cfg.tier, 1, cfg.maxTurns, rng);
  drawToFour(state.handR1, state.bagB, cfg.tier, 1, cfg.maxTurns, rng);
  drawToFour(state.handR2, state.bagB, cfg.tier, 1, cfg.maxTurns, rng);

  const ghost = computePartnerGhost(state, 0);
  state.partnerGhost = ghost.partnerGhost;
  state.partnerCands = ghost.partnerCands;
  state.partnerPivot = ghost.partnerPivot;
  return state;
}

export function createTutorialGame(
  step: 1 | 2 | 3,
  kidsMode: boolean,
  rivalDiff: RivalDifficulty,
): GameState {
  const b = createBoard('site', {});
  b.grid = {};
  b.remediatedCount = 0;

  if (step === 1) {
    b.grid['0,0'] = { tid: 'TER-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['2,0'] = { tid: 'HAZ-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
  } else if (step === 2) {
    b.grid['0,0'] = { tid: 'TER-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['1,0'] = { tid: 'SCA-H1', remaining: 0, placedTurn: 0, resolvedLocks: ['L1'] };
    b.grid['2,0'] = { tid: 'HAZ-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['-2,1'] = { tid: 'TER-03', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['-1,2'] = { tid: 'HAZ-02', remaining: 0, placedTurn: 0, resolvedLocks: [] };
  } else {
    b.grid['0,0'] = { tid: 'TER-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['1,0'] = { tid: 'SCA-H1', remaining: 0, placedTurn: 0, resolvedLocks: ['L1'] };
    b.grid['2,0'] = { tid: 'HAZ-01', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['-2,1'] = { tid: 'TER-03', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['-1,1'] = { tid: 'COM-B1', remaining: 0, placedTurn: 0, resolvedLocks: [] };
    b.grid['-1,2'] = { tid: 'COM-B1', remaining: 0, placedTurn: 0, resolvedLocks: [] };
  }
  refreshBoardLocks(b);

  const rng = createRng('tutorial');
  return {
    mode: 'site',
    tier: 'site',
    seed: 'tutorial',
    dailyDate: null,
    turn: step,
    maxTurns: 3,
    over: false,
    scout: false,
    kidsMode,
    rivalDiff,
    primaryLockKey: step === 1 ? '1,0' : null,
    boardA: b,
    boardB: createBoard('site', {}),
    bagA: makeBag('site', rng),
    bagB: makeBag('site', rng),
    creditsA: 8,
    creditsB: 6,
    grantVpA: 0,
    grantVpB: 0,
    handYou:
      step === 1
        ? [
            { tid: 'SCA-H1', marketBought: false },
            { tid: 'COM-H2', marketBought: false },
          ]
        : step === 2
          ? [
              { tid: 'COM-B1', marketBought: false },
              { tid: 'SCA-B1', marketBought: false },
            ]
          : [
              { tid: 'COM-T1', marketBought: false },
              { tid: 'SCA-T1', marketBought: false },
            ],
    handPartner: [{ tid: 'COM-H1', marketBought: false }],
    handR1: [],
    handR2: [],
    market: initMarket('site'),
    grants: [],
    grantDeck: [],
    selected: null,
    focusedLockKey: step === 1 ? '1,0' : null,
    staged: null,
    partnerGhost:
      step === 3 ? { type: 'HAND', idx: 0, tid: 'COM-H1', k: '0,-1', cost: 0, val: 5 } : null,
    partnerCands: [],
    partnerPivot: 0,
    tutorTip: null,
    research: null,
    contracts: null,
    tutorial: { active: true, step, completedStep: false },
    lastTurnSummary: 'Tutorial Mode — follow the blue banner above!',
    lastMaturationKeys: [],
    automaLog: null,
    turnRngCounter: 1,
  };
}

export function computeStagedPreview(state: GameState): { tot: number; text: string } | null {
  if (!state.staged || state.staged.type === 'LIQ') return null;
  const sim = cloneBoard(state.boardA);
  const before = scoreBoard(sim, state.grantVpA, false);
  placeTile(sim, state.staged.k, state.staged.tid, state.turn, 0);
  const after = scoreBoard(sim, state.grantVpA, false);

  const dBase = after.dBase - before.dBase;
  const dClus = after.dCluster - before.dCluster;
  const dLock = after.dLocks - before.dLocks;
  const dBal = after.dBalance - before.dBalance;
  const tot = dBase + dClus + dLock + dBal;

  const parts: string[] = [];
  if (dBase > 0) parts.push(`+${dBase} Tile`);
  if (dClus > 0) parts.push(`+${dClus} Cluster`);
  if (dLock > 0) parts.push(`+${dLock} Lock!`);
  if (dBal > 0) parts.push(`+${dBal} Balance!`);

  const bt = effectiveBuildTurns(
    state.tier,
    state.staged.tid,
    state.research,
    'A',
    Boolean(state.staged.accelerate),
  );
  const timing = bt > 1 ? ` (in ${bt}t)` : ' (next turn)';
  const ptUnit = state.kidsMode ? 'Pts' : 'VP';
  return {
    tot,
    text: `Move Preview: +${tot} ${ptUnit}${timing} — ${parts.join(' · ') || 'Connect to matching colors for full VP!'}`,
  };
}

export interface ResolveTurnEvents {
  maturedKeys: HexKey[];
  marketSpiked: boolean;
  marketDropped: boolean;
  gameEnded: boolean;
  toast?: string;
}

export function resolveTurn(prev: GameState): { state: GameState; events: ResolveTurnEvents } {
  if (prev.over || !prev.staged) {
    return {
      state: prev,
      events: { maturedKeys: [], marketSpiked: false, marketDropped: false, gameEnded: false },
    };
  }

  const next: GameState = {
    ...prev,
    boardA: cloneBoard(prev.boardA),
    boardB: cloneBoard(prev.boardB),
    bagA: [...prev.bagA],
    bagB: [...prev.bagB],
    handYou: prev.handYou.map((h) => ({ ...h })),
    handPartner: prev.handPartner.map((h) => ({ ...h })),
    handR1: prev.handR1.map((h) => ({ ...h })),
    handR2: prev.handR2.map((h) => ({ ...h })),
    market: Object.fromEntries(Object.entries(prev.market).map(([k, v]) => [k, { ...v }])),
    grants: [...prev.grants],
    grantDeck: [...prev.grantDeck],
    research: prev.research ? cloneResearchState(prev.research) : null,
    contracts: prev.contracts ? cloneContractsState(prev.contracts) : null,
    tutorial: { ...prev.tutorial },
    lastMaturationKeys: [],
    automaLog: null,
    turnRngCounter: prev.turnRngCounter + 1,
  };

  // Tutorial mode fast-resolution branch
  if (next.tutorial.active) {
    const prevSc = scoreBoard(next.boardA, 0, false);
    if (prev.staged.type === 'HAND') {
      const ht = next.handYou.splice(prev.staged.idx, 1)[0];
      placeTile(next.boardA, prev.staged.k, ht.tid, next.turn, 1);
    } else if (prev.staged.type === 'BUY') {
      next.creditsA -= prev.staged.cost;
      placeTile(next.boardA, prev.staged.k, prev.staged.tid, next.turn, 1);
    }
    if (next.partnerGhost) {
      placeTile(next.boardA, next.partnerGhost.k, next.partnerGhost.tid, next.turn, 1);
    }
    const matKeys = tickBoard(next.boardA);
    refreshBoardLocks(next.boardA);

    const newSc = scoreBoard(next.boardA, 0, false);
    const diff = newSc.total - prevSc.total;
    const parts: string[] = [];
    if (newSc.dBase - prevSc.dBase > 0) parts.push(`+${newSc.dBase - prevSc.dBase} Tile`);
    if (newSc.dCluster - prevSc.dCluster > 0) parts.push(`+${newSc.dCluster - prevSc.dCluster} Cluster`);
    if (newSc.dLocks - prevSc.dLocks > 0) parts.push(`+${newSc.dLocks - prevSc.dLocks} Lock!`);
    if (newSc.dBalance - prevSc.dBalance > 0) parts.push(`+${newSc.dBalance - prevSc.dBalance} Balance!`);

    next.lastTurnSummary = `Nice! (+${diff} VP): ${parts.join(' · ') || 'Tile active!'}`;
    next.lastMaturationKeys = matKeys;
    next.staged = null;
    next.selected = null;
    next.focusedLockKey = null;
    next.tutorTip = null;
    next.partnerGhost = null;
    next.tutorial.completedStep = true;
    return {
      state: next,
      events: { maturedKeys: matKeys, marketSpiked: false, marketDropped: false, gameEnded: false },
    };
  }

  const rng = createRng(`${next.seed}-t${next.turn}-${next.turnRngCounter}`);
  const prevSc = scoreBoard(
    next.boardA,
    next.grantVpA,
    false,
    next.contracts?.bonusVpA ?? 0,
    next.contracts?.penaltyVpA ?? 0,
  );

  // Rival AI choices (skipped in Daily Solo — Market Automa runs instead)
  const isDaily = next.mode === 'daily';
  let r1Act = null;
  let r2Act = null;
  if (!isDaily) {
    // Rival Basin Research & Contract picks
    if (next.tier === 'basin' && next.contracts) {
      const bc = pickBotContract(next, 'B', rng);
      if (bc) next.creditsB += signContract(next.contracts, 'B', bc, next.boardB, next.turn);
    }
    if (next.tier === 'basin' && next.research) {
      next.research.stagedB = pickBotResearch(
        next.research,
        'B',
        next.creditsB + 1,
        next.turn,
        next.maxTurns,
        next.contracts?.activeB ?? null,
        next.rivalDiff,
        rng,
      );
    }

    const rLabCost = next.research?.stagedB ? RESEARCH_NODES[next.research.stagedB].costPerTurn : 0;
    const exclB = new Set<HexKey>();
    r1Act = pickRivalMove(
      {
        board: next.boardB,
        hand: next.handR1,
        market: next.market,
        availCr: next.creditsB + 1 - rLabCost,
        excludedHexes: exclB,
        turn: next.turn,
        maxTurns: next.maxTurns,
        grantVP: next.grantVpB,
        research: next.research,
        team: 'B',
        activeContract: next.contracts?.activeB ?? null,
      },
      next.rivalDiff,
      rng,
    );
    let r1Spend = 0;
    const r1BuiltRes: TileId[] = [];
    if (r1Act) {
      exclB.add(r1Act.k);
      if (r1Act.type === 'BUY') {
        r1Spend = r1Act.cost;
        if (TILES[r1Act.tid].rarity === 'RES') r1BuiltRes.push(r1Act.tid);
      }
    }
    r2Act = pickRivalMove(
      {
        board: next.boardB,
        hand: next.handR2,
        market: next.market,
        availCr: next.creditsB + 1 - rLabCost - r1Spend,
        excludedHexes: exclB,
        turn: next.turn,
        maxTurns: next.maxTurns,
        grantVP: next.grantVpB,
        research: next.research,
        team: 'B',
        activeContract: next.contracts?.activeB ?? null,
        extraBuiltRes: r1BuiltRes,
      },
      next.rivalDiff,
      rng,
    );
  }

  // Step 1: Existing Build Timer Ticks & Maturation
  const matKeysA = tickBoard(next.boardA);
  tickBoard(next.boardB);
  next.lastMaturationKeys = matKeysA;

  // Step 2: Liquidations + Stipend (+1 Cr/turn)
  next.creditsA += 1;
  next.creditsB += 1;
  if (prev.staged.type === 'LIQ') {
    const ht = next.handYou.splice(prev.staged.idx, 1)[0];
    if (ht) next.creditsA += liquidationValue(ht);
  }

  // Step 3: Shared Market Purchases & Royalties
  const buys: Record<string, [number, number]> = {};
  const recBuy = (
    tid: TileId,
    teamIdx: 0 | 1,
    price: number,
    royaltyTo?: 'A' | 'B',
    royaltyAmount?: number,
  ) => {
    const isRes = TILES[tid].rarity === 'RES';
    if (!isRes && next.market[tid]) {
      if (!buys[tid]) buys[tid] = [0, 0];
      buys[tid][teamIdx] += 1;
    }
    if (teamIdx === 0) {
      next.creditsA -= price;
      if (royaltyTo === 'B' && royaltyAmount) next.creditsB += royaltyAmount;
    } else {
      next.creditsB -= price;
      if (royaltyTo === 'A' && royaltyAmount) next.creditsA += royaltyAmount;
    }
  };

  if (prev.staged.type === 'BUY' && next.creditsA >= prev.staged.cost) {
    recBuy(prev.staged.tid, 0, prev.staged.cost, prev.staged.royaltyTo, prev.staged.royaltyAmount);
  }
  if (
    next.partnerGhost &&
    next.partnerGhost.type === 'BUY' &&
    next.creditsA >= next.partnerGhost.cost
  ) {
    recBuy(
      next.partnerGhost.tid,
      0,
      next.partnerGhost.cost,
      next.partnerGhost.royaltyTo,
      next.partnerGhost.royaltyAmount,
    );
  }
  if (r1Act && r1Act.type === 'BUY' && next.creditsB >= r1Act.cost) {
    recBuy(r1Act.tid, 1, r1Act.cost, r1Act.royaltyTo, r1Act.royaltyAmount);
  }
  if (r2Act && r2Act.type === 'BUY' && next.creditsB >= r2Act.cost) {
    recBuy(r2Act.tid, 1, r2Act.cost, r2Act.royaltyTo, r2Act.royaltyAmount);
  }

  // Step 4: Board Placements & Foundation Creation
  if (prev.staged.type === 'HAND') {
    const ht = next.handYou.splice(prev.staged.idx, 1)[0];
    if (ht) {
      const accel = Boolean(prev.staged.accelerate) && next.creditsA >= 3;
      if (accel) next.creditsA -= 3;
      const bt = effectiveBuildTurns(next.tier, ht.tid, next.research, 'A', accel);
      placeTile(next.boardA, prev.staged.k, ht.tid, next.turn, bt);
    }
  } else if (prev.staged.type === 'BUY') {
    const accel = Boolean(prev.staged.accelerate) && next.creditsA >= 3;
    if (accel) next.creditsA -= 3;
    const bt = effectiveBuildTurns(next.tier, prev.staged.tid, next.research, 'A', accel);
    placeTile(next.boardA, prev.staged.k, prev.staged.tid, next.turn, bt);
  }

  if (next.partnerGhost) {
    if (next.partnerGhost.type === 'HAND' && next.partnerGhost.idx !== undefined) {
      const ht = next.handPartner.splice(next.partnerGhost.idx, 1)[0];
      if (ht) {
        const bt = effectiveBuildTurns(next.tier, ht.tid, next.research, 'A', false);
        placeTile(next.boardA, next.partnerGhost.k, ht.tid, next.turn, bt);
      }
    } else if (next.partnerGhost.type === 'BUY') {
      const bt = effectiveBuildTurns(next.tier, next.partnerGhost.tid, next.research, 'A', false);
      placeTile(next.boardA, next.partnerGhost.k, next.partnerGhost.tid, next.turn, bt);
    }
  }

  if (r1Act) {
    if (r1Act.type === 'HAND' && r1Act.idx !== undefined) next.handR1.splice(r1Act.idx, 1);
    const bt = effectiveBuildTurns(next.tier, r1Act.tid, next.research, 'B', false);
    placeTile(next.boardB, r1Act.k, r1Act.tid, next.turn, bt);
  }
  if (r2Act) {
    if (r2Act.type === 'HAND' && r2Act.idx !== undefined) next.handR2.splice(r2Act.idx, 1);
    const bt = effectiveBuildTurns(next.tier, r2Act.tid, next.research, 'B', false);
    placeTile(next.boardB, r2Act.k, r2Act.tid, next.turn, bt);
  }

  // Step 5: "Between" Lock Projection
  refreshBoardLocks(next.boardA);
  refreshBoardLocks(next.boardB);

  // Step 6: Research Progression (Basin)
  const extraNotes: string[] = [];
  if (next.research) {
    const rRes = resolveResearchStep(next.research, next.turn, next.creditsA, next.creditsB);
    next.creditsA += rRes.creditsDeltaA;
    next.creditsB += rRes.creditsDeltaB;
    extraNotes.push(...rRes.notesA);
  }

  // Step 7: Ecosystem-Service Income (Stewardship Overhead Cap) & Market Update
  next.creditsA += calcStewardshipNet(grossBoardIncome(next.boardA));
  next.creditsB += calcStewardshipNet(grossBoardIncome(next.boardB));

  let marketSpiked = false;
  let marketDropped = false;
  if (next.tier !== 'site') {
    let effectiveBuys = buys;
    if (isDaily) {
      const automa = runDailyMarketAutoma(next.market, buys, rng);
      effectiveBuys = automa.buys;
      next.automaLog = automa.log;
    }
    const mev = updateMarketAfterBuys(next.market, effectiveBuys);
    marketSpiked = mev.spiked;
    marketDropped = mev.dropped;

    // Step 8: Public Grants & Strings-Attached Contract Deadlines
    for (let i = next.grants.length - 1; i >= 0; i--) {
      const gr = next.grants[i];
      const ca = next.contracts ? next.turn > next.contracts.freezeUntilA && checkGrant(gr.id, next.boardA) : checkGrant(gr.id, next.boardA);
      const cb = isDaily
        ? false
        : next.contracts
          ? next.turn > next.contracts.freezeUntilB && checkGrant(gr.id, next.boardB)
          : checkGrant(gr.id, next.boardB);

      if (ca || cb) {
        if (ca && cb) {
          next.grantVpA += gr.vp / 2;
          next.creditsA += gr.cr / 2;
          next.grantVpB += gr.vp / 2;
          next.creditsB += gr.cr / 2;
          extraNotes.push(`Split Grant +${gr.vp / 2}`);
        } else if (ca) {
          next.grantVpA += gr.vp;
          next.creditsA += gr.cr;
          extraNotes.push(`Grant +${gr.vp}!`);
        } else {
          next.grantVpB += gr.vp;
          next.creditsB += gr.cr;
        }
        next.grants.splice(i, 1);
        if (next.grantDeck.length > 0) next.grants.push(next.grantDeck.shift()!);
      }
    }

    if (next.contracts) {
      extraNotes.push(
        ...resolveContractsStep(next.contracts, next.boardA, next.boardB, next.research, next.turn, false),
      );
    }
  }

  // Build plain-English summary of why points changed
  const newSc = scoreBoard(
    next.boardA,
    next.grantVpA,
    false,
    next.contracts?.bonusVpA ?? 0,
    next.contracts?.penaltyVpA ?? 0,
  );
  const diffTot = newSc.total - prevSc.total;
  if (diffTot > 0) {
    const parts: string[] = [];
    if (newSc.dBase - prevSc.dBase > 0) parts.push(`+${newSc.dBase - prevSc.dBase} Tiles`);
    if (newSc.dCluster - prevSc.dCluster > 0) parts.push(`+${newSc.dCluster - prevSc.dCluster} Clusters`);
    if (newSc.dLocks - prevSc.dLocks > 0) parts.push(`+${newSc.dLocks - prevSc.dLocks} Locks`);
    if (newSc.dBalance - prevSc.dBalance > 0) parts.push(`+${newSc.dBalance - prevSc.dBalance} Balance`);
    const suffix = extraNotes.length ? ` · ${extraNotes.join(' · ')}` : '';
    next.lastTurnSummary = `Last Turn (+${diffTot} VP): ${parts.join(' · ') || 'Bonus'}${suffix}`;
  } else if (extraNotes.length > 0) {
    next.lastTurnSummary = extraNotes.join(' · ');
  } else {
    next.lastTurnSummary = 'Tiles placed as foundations! They finish growing and score points next turn.';
  }

  // Step 9: Hand Replenishment & Endgame Check (+1 Final Ecological Cycle)
  drawToFour(next.handYou, next.bagA, next.tier, next.turn, next.maxTurns, rng);
  drawToFour(next.handPartner, next.bagA, next.tier, next.turn, next.maxTurns, rng);
  drawToFour(next.handR1, next.bagB, next.tier, next.turn, next.maxTurns, rng);
  drawToFour(next.handR2, next.bagB, next.tier, next.turn, next.maxTurns, rng);

  next.staged = null;
  next.selected = null;
  next.focusedLockKey = null;
  next.tutorTip = null;

  const fullA =
    Object.keys(next.boardA.grid).length === next.boardA.hexes.length &&
    !Object.values(next.boardA.grid).some((p) => p.tid === 'HAZ-02');
  const fullB =
    isDaily ||
    (Object.keys(next.boardB.grid).length === next.boardB.hexes.length &&
      !Object.values(next.boardB.grid).some((p) => p.tid === 'HAZ-02'));

  if (next.turn >= next.maxTurns || (fullA && fullB)) {
    // +1 Final Ecological Cycle (1 final build timer tick)
    const finalMatA = tickBoard(next.boardA);
    tickBoard(next.boardB);
    next.lastMaturationKeys = [...next.lastMaturationKeys, ...finalMatA];
    if (next.contracts) {
      resolveContractsStep(next.contracts, next.boardA, next.boardB, next.research, next.turn, true);
    }
    next.over = true;
    next.partnerGhost = null;
    return {
      state: next,
      events: {
        maturedKeys: next.lastMaturationKeys,
        marketSpiked,
        marketDropped,
        gameEnded: true,
      },
    };
  }

  next.turn += 1;
  const ghost = computePartnerGhost(next, 0);
  next.partnerGhost = ghost.partnerGhost;
  next.partnerCands = ghost.partnerCands;
  next.partnerPivot = ghost.partnerPivot;

  return {
    state: next,
    events: {
      maturedKeys: matKeysA,
      marketSpiked,
      marketDropped,
      gameEnded: false,
    },
  };
}

export function stageResearchNode(state: GameState, nodeId: ResearchNodeId | null): GameState {
  if (!state.research || state.over) return state;
  const research = cloneResearchState(state.research);
  research.stagedA = nodeId;
  const next: GameState = { ...state, research };
  const ghost = computePartnerGhost(next, next.partnerPivot);
  next.partnerGhost = ghost.partnerGhost;
  next.partnerCands = ghost.partnerCands;
  next.partnerPivot = ghost.partnerPivot;
  return next;
}
