import { describe, expect, it } from 'vitest';
import { createBoard, placeTile, refreshBoardLocks, tickBoard } from '../../src/engine/board';
import { createNewGame, resolveTurn } from '../../src/engine/gameReducer';
import { matchLockPair } from '../../src/engine/locks';
import { generateMirroredMap } from '../../src/engine/mapGen';
import { drawToFour, getMarketPrice, initMarket, makeBag, updateMarketAfterBuys } from '../../src/engine/market';
import { createRng } from '../../src/engine/rng';
import {
  calcStewardshipNet,
  clusterBonusForSize,
  grossBoardIncome,
  liquidationValue,
  scoreBoard,
} from '../../src/engine/scoring';
import { SITE_PLAYABLE, WATER_PLAYABLE, type HandTile } from '../../src/contracts';

describe('ECOTONE v2 Pure Engine — Scoring & Economy', () => {
  it('applies exact 50% isolation penalty when a matured tile has 0 synergistic neighbors', () => {
    const b = createBoard('site', { '0,0': 'TER-01' });
    // Place SCA-B1 (4 VP) isolated from water & biota at (2,0)
    placeTile(b, '2,0', 'SCA-B1', 1, 0);
    const s = scoreBoard(b, 0, false);
    expect(s.sB).toBe(2); // floor(4 * 0.5)
    expect(s.dBase).toBe(2);
    expect(s.dCluster).toBe(0);
    expect(s.dBalance).toBe(0);
  });

  it('applies exact 2+ tile cluster bonus table capped at k=6', () => {
    expect(clusterBonusForSize(1)).toBe(0);
    expect(clusterBonusForSize(2)).toBe(1);
    expect(clusterBonusForSize(3)).toBe(3);
    expect(clusterBonusForSize(4)).toBe(6);
    expect(clusterBonusForSize(5)).toBe(10);
    expect(clusterBonusForSize(6)).toBe(15);
    expect(clusterBonusForSize(7)).toBe(15);

    const b = createBoard('watershed', {});
    const coords = ['0,0', '1,0', '2,0', '0,1', '1,1', '2,1', '-1,0'];
    for (const k of coords) placeTile(b, k, 'COM-B1', 1, 0);
    const s = scoreBoard(b, 0, false);
    expect(s.dCluster).toBe(15); // 7 connected Biota capped at 6 -> +15
  });

  it('calculates Balance Bonus as floor(1.5 * min(H, B, T))', () => {
    const b = createBoard('site', { '-1,0': 'TER-01', '-2,1': 'TER-03' });
    // H: SCA-H1 (4) + COM-H1 (2) = 6; B: SCA-B1 (4) = 4; T: COM-T1 (2) + COM-T1 (2) = 4 -> min 4 -> floor(6)
    placeTile(b, '0,0', 'SCA-H1', 1, 0);
    placeTile(b, '1,0', 'COM-H1', 1, 0);
    placeTile(b, '-1,1', 'SCA-B1', 1, 0);
    placeTile(b, '0,1', 'COM-T1', 1, 0);
    placeTile(b, '1,1', 'COM-T1', 1, 0);
    const s = scoreBoard(b, 0, false);
    expect(s.sH).toBe(6);
    expect(s.sB).toBe(4);
    expect(s.sT).toBe(4);
    expect(s.dBalance).toBe(Math.floor(1.5 * 4)); // 6
    expect(s.dBalance).toBe(6);

    // Odd min test: min = 3 -> floor(1.5 * 3) = 4
    const b2 = createBoard('site', { '-1,0': 'TER-01', '-2,1': 'TER-03' });
    placeTile(b2, '0,0', 'COM-H1', 1, 0); // 2
    placeTile(b2, '1,0', 'COM-H1', 1, 0); // 2 -> H=4
    placeTile(b2, '-1,1', 'COM-B1', 1, 0); // 2
    placeTile(b2, '-1,2', 'COM-B1', 1, 0); // 2 -> B=4
    placeTile(b2, '0,1', 'COM-T1', 1, 0); // 2
    placeTile(b2, '0,2', 'COM-T2', 1, 0); // 1 -> T=3
    const s2 = scoreBoard(b2, 0, false);
    expect(Math.min(s2.sH, s2.sB, s2.sT)).toBe(3);
    expect(s2.dBalance).toBe(4);
  });

  it('reproduces Spec 1.4 worked comparison: isolated vs clustered vs integrated', () => {
    // 1. Isolated Tree-Spam: 4 isolated COM-B1 (2 VP -> 1 VP each) + unbuffered HAZ-01 (-4) + unfilled L1 (-2)
    // Spec 1.4 uses v=3 illustrative Forests: check exact v2 hazard & penalty mechanics
    const isolated = createBoard('site', { '-1,0': 'TER-01', '0,0': 'TER-01', '2,0': 'HAZ-01' });
    placeTile(isolated, '-2,2', 'COM-B1', 1, 0);
    placeTile(isolated, '0,2', 'COM-B1', 1, 0);
    placeTile(isolated, '2,-2', 'COM-B1', 1, 0);
    placeTile(isolated, '0,-2', 'COM-B1', 1, 0);
    const si = scoreBoard(isolated, 0, true);
    expect(si.dBase).toBe(4); // 4 * floor(2/2)
    expect(si.pHazard).toBe(6); // -4 HAZ-01 - 2 unfilled L1 lock
    expect(si.total).toBe(0); // floored at 0

    // 2. Integrated system solving L1 lock + mitigation cancels HAZ-01 penalty
    const integrated = createBoard('site', { '-1,0': 'TER-01', '0,0': 'TER-01', '2,0': 'HAZ-01' });
    placeTile(integrated, '1,0', 'SCA-H1', 1, 0); // L1 lock (+6) + buffers HAZ-01
    refreshBoardLocks(integrated);
    placeTile(integrated, '0,1', 'COM-H1', 1, 0); // Hydro cluster 2 (+1)
    placeTile(integrated, '-1,1', 'COM-B1', 1, 0); // Biota adj. River (full 2)
    placeTile(integrated, '0,2', 'COM-T1', 1, 0); // Tech adj. COM-T1 below
    placeTile(integrated, '1,1', 'COM-T1', 1, 0); // Tech adj. COM-T1
    const sint = scoreBoard(integrated, 0, true);
    expect(sint.dLocks).toBe(6);
    expect(sint.pHazard).toBe(0);
    expect(sint.dBalance).toBe(Math.floor(1.5 * Math.min(sint.sH, sint.sB, sint.sT)));
    expect(sint.total).toBeGreaterThan(si.total);
  });

  it('rejects backdoor mitigation tiles not adjacent to river/estuary (Spec 5.1 patch)', () => {
    const b = createBoard('site', { '0,0': 'TER-01', '2,0': 'HAZ-01' });
    // (2,-1) is adjacent to HAZ-01 (2,0) but dist 2 from TER-01 (0,0) -> NOT a valid runoff buffer
    placeTile(b, '2,-1', 'SCA-H1', 1, 0);
    expect(scoreBoard(b, 0, true).pHazard).toBe(6); // -4 unbuffered HAZ-01, -2 unfilled L1 lock

    // Placing SCA-H1 at (1,0) solves L1 and IS dist 1 from both HAZ-01 and TER-01
    placeTile(b, '1,0', 'SCA-H1', 1, 0);
    refreshBoardLocks(b);
    expect(scoreBoard(b, 0, true).pHazard).toBe(0);
  });

  it('enforces exact Stewardship Overhead cap at 5 Cr/turn net', () => {
    expect(calcStewardshipNet(0)).toBe(0);
    expect(calcStewardshipNet(1)).toBe(1);
    expect(calcStewardshipNet(2)).toBe(2);
    expect(calcStewardshipNet(3)).toBe(3);
    expect(calcStewardshipNet(4)).toBe(3);
    expect(calcStewardshipNet(5)).toBe(4);
    expect(calcStewardshipNet(6)).toBe(4);
    expect(calcStewardshipNet(7)).toBe(5);
    expect(calcStewardshipNet(8)).toBe(5);
    expect(calcStewardshipNet(12)).toBe(5);
  });

  it('computes liquidation values and COM-T2 Biota adjacency yield accurately', () => {
    expect(liquidationValue({ tid: 'COM-H1', marketBought: false })).toBe(2);
    expect(liquidationValue({ tid: 'SCA-H1', marketBought: false })).toBe(4);
    expect(liquidationValue({ tid: 'RES-H1', marketBought: false })).toBe(5);
    expect(liquidationValue({ tid: 'SCA-H1', marketBought: true })).toBe(0); // anti-grief patch

    const b = createBoard('watershed', { '0,0': 'TER-03' });
    placeTile(b, '2,0', 'COM-T2', 1, 0); // isolated from Biota -> +1
    expect(grossBoardIncome(b)).toBe(1);
    placeTile(b, '1,0', 'COM-T2', 1, 0); // adj TER-03 -> +2
    expect(grossBoardIncome(b)).toBe(3);
  });

  it('applies opposing dynamic Market curves (Nature Scarcity +3 cap, Tech Wright Law +4 Q)', () => {
    const m = initMarket('watershed');
    expect(getMarketPrice(m, 'SCA-H1')).toBe(7);
    expect(getMarketPrice(m, 'SCA-T1')).toBe(8);

    // Contested Nature buy spikes +3 steps (7 -> 11), NOT +4
    updateMarketAfterBuys(m, { 'SCA-H1': [1, 1], 'SCA-T1': [1, 1] });
    expect(m['SCA-H1'].s).toBe(3);
    expect(getMarketPrice(m, 'SCA-H1')).toBe(11);
    // Contested Tech buy adds +4 Q -> s=3 -> 8 - 3 = 5 Cr
    expect(m['SCA-T1'].q).toBe(4);
    expect(getMarketPrice(m, 'SCA-T1')).toBe(5);

    // Next turn with 0 Nature buys -> Nursery Recovery cools s by -1 (3 -> 2 -> 9 Cr)
    updateMarketAfterBuys(m, {});
    expect(m['SCA-H1'].s).toBe(2);
    expect(getMarketPrice(m, 'SCA-H1')).toBe(9);
    // Tech learning curve is permanent (never decays upward)
    expect(getMarketPrice(m, 'SCA-T1')).toBe(5);
  });

  it('matches L1-L8 locks properly for Site and Watershed pools', () => {
    expect(matchLockPair('HAZ-01', 'TER-01', SITE_PLAYABLE)).toEqual(['L1', ['SCA-H1', 'COM-H2']]);
    expect(matchLockPair('HAZ-01', 'TER-02', WATER_PLAYABLE)?.[0]).toBe('L1');
    expect(matchLockPair('TER-03', 'TER-03', WATER_PLAYABLE)?.[0]).toBe('L4');
    expect(matchLockPair('HAZ-01', 'TER-03', WATER_PLAYABLE)?.[0]).toBe('L6');
  });
});

describe('ECOTONE Procedural Map Generation (20 Seeds)', () => {
  it('generates valid mirrored Site maps with guaranteed Turn-1 L1 Lock across 20 seeds', () => {
    for (let i = 1; i <= 20; i++) {
      const seed = `site-seed-${i}`;
      const res = generateMirroredMap('site', seed);
      const bA = createBoard('site', res.seedMap);
      const bB = createBoard('site', res.seedMap);
      expect(bA.hexes.length).toBe(19);
      expect(Object.keys(bA.grid).length).toBe(5);
      expect(bA.locks[res.primaryLockKey]).toBeDefined();
      expect(bA.locks[res.primaryLockKey].lids).toContain('L1');
      expect(bB.grid).toEqual(bA.grid);
    }
  });

  it('generates valid mirrored Watershed maps with guaranteed Turn-1 L1 Lock across 20 seeds', () => {
    for (let i = 1; i <= 20; i++) {
      const seed = `water-seed-${i}`;
      const res = generateMirroredMap('watershed', seed);
      const bA = createBoard('watershed', res.seedMap);
      const bB = createBoard('watershed', res.seedMap);
      expect(bA.hexes.length).toBe(37);
      expect(Object.keys(bA.grid).length).toBe(9);
      expect(bA.locks[res.primaryLockKey]).toBeDefined();
      expect(bA.locks[res.primaryLockKey].lids).toContain('L1');
      expect(bB.grid).toEqual(bA.grid);
    }
  });
});

describe('ECOTONE Late-Cycle Bag Pruning & Final Ecological Cycle', () => {
  it('filters out 3-turn Scarce tiles starting Turn (maxTurns - 2)', () => {
    const rng = createRng('prune-test');
    const bag = Array(12).fill('SCA-H2'); // all 3-turn tiles
    const hand: HandTile[] = [];
    drawToFour(hand, bag, 'watershed', 11, 13, rng);
    expect(hand.length).toBe(4);
    for (const ht of hand) {
      expect(['SCA-H2', 'SCA-B2', 'SCA-T2']).not.toContain(ht.tid);
    }
    expect(makeBag('site', rng).length).toBe(6 * 3 + 3 * 2); // 24 tiles
    expect(makeBag('watershed', rng).length).toBe(6 * 4 + 6 * 2); // 36 tiles
  });

  it('executes +1 Final Ecological Cycle so 1-turn placements on the final turn mature', () => {
    let g = createNewGame('site', { seed: 'final-cycle-seed' });
    g.turn = g.maxTurns;
    g.staged = { type: 'LIQ', idx: 0, tid: g.handYou[0].tid, cost: 0 };
    const { state: after, events } = resolveTurn(g);
    expect(events.gameEnded).toBe(true);
    expect(after.over).toBe(true);
    // Any foundation placed earlier with remaining=1 ticks down to 0
    const b = createBoard('site', { '0,0': 'TER-01' });
    placeTile(b, '1,0', 'COM-H1', 8, 1);
    expect(b.grid['1,0'].remaining).toBe(1);
    tickBoard(b);
    expect(b.grid['1,0'].remaining).toBe(0);
  });
});
