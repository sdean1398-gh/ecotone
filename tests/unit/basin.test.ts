import { describe, expect, it } from 'vitest';
import { createBoard, placeTile, refreshBoardLocks } from '../../src/engine/board';
import {
  canSignContract,
  initContractsState,
  resolveContractsStep,
  signContract,
} from '../../src/engine/contractsEngine';
import { createNewGame } from '../../src/engine/gameReducer';
import { computePartnerGhost, pickBotContract, pickBotResearch, rankBotMoves } from '../../src/engine/ai';
import { legalHexesFor } from '../../src/engine/locks';
import { generateMirroredMap } from '../../src/engine/mapGen';
import {
  canResearchNode,
  effectiveBuildTurns,
  getResTileAccess,
  initResearchState,
  resolveResearchStep,
} from '../../src/engine/research';
import { createRng } from '../../src/engine/rng';
import { checkGrant, scoreBoard } from '../../src/engine/scoring';

describe('Phase 3B — Tier 3 Basin 61-Hex Map Generation (20 Seeds)', () => {
  it('generates exact 61-hex mirrored Basin boards with 13 anchors and Turn-1 L1 Lock across 20 seeds', () => {
    for (let i = 1; i <= 20; i++) {
      const res = generateMirroredMap('basin', `basin-seed-${i}`);
      const bA = createBoard('basin', res.seedMap);
      const bB = createBoard('basin', res.seedMap);
      expect(bA.hexes.length).toBe(61);
      expect(Object.keys(bA.grid).length).toBe(13);

      const tids = Object.values(bA.grid).map((p) => p.tid);
      expect(tids.filter((t) => t === 'TER-02').length).toBe(1);
      expect(tids.filter((t) => t === 'TER-01').length).toBe(4);
      expect(tids.filter((t) => t === 'HAZ-01').length).toBe(3);
      expect(tids.filter((t) => t === 'HAZ-02').length).toBe(3);
      expect(tids.filter((t) => t === 'TER-03').length).toBe(2);

      expect(bA.locks[res.primaryLockKey]).toBeDefined();
      expect(bA.locks[res.primaryLockKey].lids).toContain('L1');
      expect(bB.grid).toEqual(bA.grid);
    }
  });
});

describe('Phase 3B — 9-Node Research Tree, Exclusivity & Max-1 Landmark Cap', () => {
  it('enforces prerequisites including cross-track R-B0 requirement on R-T2', () => {
    const r = initResearchState();
    expect(canResearchNode(r, 'A', 'R-H0', 10).ok).toBe(true);
    expect(canResearchNode(r, 'A', 'R-H1', 20).ok).toBe(false);
    expect(canResearchNode(r, 'A', 'R-T2', 20).ok).toBe(false);

    // Complete R-T0 and R-T1 only — R-T2 still blocked without R-B0
    r.nodesA['R-T0'].completedTurn = 1;
    r.nodesA['R-T1'].completedTurn = 2;
    expect(canResearchNode(r, 'A', 'R-T2', 20).ok).toBe(false);
    expect(canResearchNode(r, 'A', 'R-T2', 20).reason).toContain('R-B0');

    // Complete R-B0 — R-T2 now unlocked for funding (7 Cr/t x 2 lab turns)
    r.nodesA['R-B0'].completedTurn = 3;
    expect(canResearchNode(r, 'A', 'R-T2', 6).ok).toBe(false);
    expect(canResearchNode(r, 'A', 'R-T2', 7).ok).toBe(true);

    // Advance Row 3 across 2 turns
    r.stagedA = 'R-T2';
    const t4 = resolveResearchStep(r, 4, 10, 10);
    expect(t4.creditsDeltaA).toBe(-7);
    expect(r.nodesA['R-T2'].completedTurn).toBeNull();
    expect(r.nodesA['R-T2'].progress).toBe(1);

    r.stagedA = 'R-T2';
    const t5 = resolveResearchStep(r, 5, 10, 10);
    expect(t5.creditsDeltaA).toBe(-7);
    expect(r.nodesA['R-T2'].completedTurn).toBe(5);
    expect(r.firstMover['R-T2']).toBe('A');
    expect(r.exclusivityUntil['R-T2']).toBe(8); // T+1..T+3 = turns 6, 7, 8
  });

  it('reduces 3-turn build timer to 2 turns once Row-1 prerequisite is done', () => {
    const r = initResearchState();
    expect(effectiveBuildTurns('basin', 'SCA-H2', r, 'A', false)).toBe(3);
    expect(effectiveBuildTurns('basin', 'SCA-H2', r, 'A', true)).toBe(2);
    r.nodesA['R-H0'].completedTurn = 2;
    expect(effectiveBuildTurns('basin', 'SCA-H2', r, 'A', false)).toBe(2);
  });

  it('enforces 3-turn First-Mover Exclusivity window, open licensing royalty from T+4, and same-turn TIE = 0 royalty', () => {
    const r = initResearchState();
    r.nodesA['R-H0'].completedTurn = 1;
    r.stagedA = 'R-H1'; // unlocks RES-H2 (10 Cr, +2 royalty)
    resolveResearchStep(r, 3, 20, 20);
    expect(r.firstMover['R-H1']).toBe('A');
    expect(r.exclusivityUntil['R-H1']).toBe(6); // T+1..T+3 = turns 4, 5, 6

    // Rival B blocked during turns 4, 5, 6
    expect(getResTileAccess(r, 'B', 'RES-H2', 4, []).reason).toBe('EXCLUSIVE');
    expect(getResTileAccess(r, 'B', 'RES-H2', 5, []).reason).toBe('EXCLUSIVE');
    expect(getResTileAccess(r, 'B', 'RES-H2', 6, []).reason).toBe('EXCLUSIVE');

    // Open-licensed on turn 7 (T+4) with +2 Cr royalty to Team A
    const open = getResTileAccess(r, 'B', 'RES-H2', 7, []);
    expect(open.available).toBe(true);
    expect(open.royaltyTo).toBe('A');
    expect(open.royaltyAmount).toBe(2);
    expect(open.totalCost).toBe(12);

    // Same-turn tie grants mutual access with 0 royalty
    const rTie = initResearchState();
    rTie.nodesA['R-B0'].completedTurn = 1;
    rTie.nodesB['R-B0'].completedTurn = 1;
    rTie.stagedA = 'R-B1';
    rTie.stagedB = 'R-B1';
    resolveResearchStep(rTie, 2, 20, 20);
    expect(rTie.firstMover['R-B1']).toBe('TIE');
    expect(getResTileAccess(rTie, 'A', 'RES-B1', 3, []).royaltyAmount).toBe(0);
    expect(getResTileAccess(rTie, 'B', 'RES-B1', 3, []).royaltyAmount).toBe(0);
  });

  it('enforces max-1 Unique Landmark cap per specific RES-* tile (including same-turn teammate guard)', () => {
    const r = initResearchState();
    r.nodesA['R-H0'].completedTurn = 1;
    r.nodesA['R-H1'].completedTurn = 2;
    const b = createBoard('basin', { '0,0': 'TER-01' });
    expect(getResTileAccess(r, 'A', 'RES-H2', 3, b.builtRes).available).toBe(true);
    placeTile(b, '1,0', 'RES-H2', 3, 2);
    expect(b.builtRes).toContain('RES-H2');
    expect(getResTileAccess(r, 'A', 'RES-H2', 4, b.builtRes).reason).toBe('LANDMARK_CAP');
    expect(legalHexesFor(b, 'RES-H2')).toEqual([]);

    // Same-turn guard: if teammate already staged RES-H2, Partner Bot excludes RES-H2
    const g = createNewGame('basin', { seed: 'landmark-guard' });
    g.research!.nodesA['R-H0'].completedTurn = 1;
    g.research!.nodesA['R-H1'].completedTurn = 2;
    g.creditsA = 30;
    g.staged = { type: 'BUY', tid: 'RES-H2', k: '0,0', cost: 10 };
    const ghost = computePartnerGhost(g, 0);
    if (ghost.partnerGhost?.type === 'BUY') {
      expect(ghost.partnerGhost.tid).not.toBe('RES-H2');
    }
    const movesWithExtra = rankBotMoves({
      board: g.boardA,
      hand: [],
      market: {},
      availCr: 30,
      excludedHexes: new Set(),
      turn: 3,
      maxTurns: 26,
      grantVP: 0,
      research: g.research,
      team: 'A',
      extraBuiltRes: ['RES-H2'],
    });
    expect(movesWithExtra.some((m) => m.tid === 'RES-H2')).toBe(false);
  });

  it('supports RES-T2 Universal Bridge multi-axis lock bonus (capped at +12) and RES-B1 adjacent HAZ-01 cancel', () => {
    // Multi-axis lock: L1 (HAZ-01 <-> TER-01) + L4 (TER-03 <-> TER-03) intersecting at (0,0)
    const b = createBoard('basin', {
      '-1,0': 'HAZ-01',
      '1,0': 'TER-01',
      '0,-1': 'TER-03',
      '0,1': 'TER-03',
    });
    expect(b.locks['0,0'].isMultiAxis).toBe(true);
    expect(legalHexesFor(b, 'RES-T2')).toContain('0,0');
    placeTile(b, '0,0', 'RES-T2', 1, 0);
    refreshBoardLocks(b);
    expect(b.grid['0,0'].resolvedLocks.length).toBeGreaterThanOrEqual(2);
    expect(checkGrant('PG-11', b)).toBe(true);
    const sc = scoreBoard(b, 0, true);
    expect(sc.dLocks).toBe(12); // L1 (+6) + L4 (+6) = +12 cap

    // RES-B1 cancels 1 adjacent HAZ-01 penalty even without River adjacency
    const b2 = createBoard('basin', { '0,0': 'HAZ-01', '2,0': 'HAZ-01' });
    placeTile(b2, '1,0', 'RES-B1', 1, 0);
    const sc2 = scoreBoard(b2, 0, true);
    expect(sc2.pHazard).toBe(4); // only 1 of the 2 HAZ-01 remains unbuffered!
  });
});

describe('Phase 3B — Strings-Attached Contracts & Basin AI', () => {
  it('pays upfront credits, awards Pass VP when met, and applies Fail VP + 2-turn Grant Freeze on breach', () => {
    const rng = createRng('contract-test');
    const c = initContractsState(rng);
    const bA = createBoard('basin', { '0,0': 'HAZ-02' });
    const bB = createBoard('basin', { '0,0': 'HAZ-02' });

    const upfront = signContract(c, 'A', 'SG-02', bA, 2); // +10 Cr, 6t deadline (T8), +14/-6 VP
    expect(upfront).toBe(10);
    expect(canSignContract(c, 'A', 'SG-01', 2).ok).toBe(false); // max 1 active

    // Miss deadline at Turn 8 -> -6 VP and Grant Freeze through Turn 10
    resolveContractsStep(c, bA, bB, null, 8, false);
    expect(c.activeA).toBeNull();
    expect(c.penaltyVpA).toBe(6);
    expect(c.freezeUntilA).toBe(10);
    expect(canSignContract(c, 'A', 'SG-01', 9).ok).toBe(false);
    expect(canSignContract(c, 'A', 'SG-01', 11).ok).toBe(true);

    // Sign SG-04 and complete a Row-3 Research node -> +14 VP Pass
    const r = initResearchState();
    r.nodesA['R-H2'].completedTurn = 12;
    signContract(c, 'A', 'SG-04', bA, 11);
    resolveContractsStep(c, bA, bB, r, 12, false);
    expect(c.bonusVpA).toBe(14);
    expect(c.activeA).toBeNull();
  });

  it('guides Basin AI to pick valid research nodes, contracts, and boost active contract tiles', () => {
    const rng = createRng('basin-ai');
    const g = createNewGame('basin', { seed: 'basin-ai-seed', rivalDiff: 'hard' });
    const rn = pickBotResearch(g.research!, 'B', 15, 2, 26, null, 'hard', rng);
    expect(rn).not.toBeNull();
    expect(['R-H0', 'R-B0', 'R-T0']).toContain(rn);

    const cn = pickBotContract({ ...g, turn: 2 }, 'B', rng);
    if (cn) expect(g.contracts!.available).toContain(cn);

    // Active SG-02 (Blight) boosts remediator placement onto HAZ-02
    g.contracts!.activeA = {
      id: 'SG-02',
      signedTurn: 1,
      deadlineTurn: 7,
      baselineL12Count: 0,
      upfrontPaid: true,
    };
    const blightKey = Object.entries(g.boardA.grid).find(([, p]) => p.tid === 'HAZ-02')![0];
    const noC = rankBotMoves({
      board: g.boardA,
      hand: [{ tid: 'COM-B1', marketBought: false }],
      market: {},
      availCr: 0,
      excludedHexes: new Set(),
      turn: 2,
      maxTurns: 26,
      grantVP: 0,
    });
    const withC = rankBotMoves({
      board: g.boardA,
      hand: [{ tid: 'COM-B1', marketBought: false }],
      market: {},
      availCr: 0,
      excludedHexes: new Set(),
      turn: 2,
      maxTurns: 26,
      grantVP: 0,
      activeContract: g.contracts!.activeA,
    });
    const bValNo = noC.find((m) => m.k === blightKey)?.val ?? -999;
    const bValWith = withC.find((m) => m.k === blightKey)?.val ?? -999;
    expect(bValWith).toBeGreaterThan(bValNo);
  });
});
