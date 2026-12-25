import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/engine/gameReducer';
import { generateMirroredMap } from '../../src/engine/mapGen';
import { scoreBoard } from '../../src/engine/scoring';
import {
  DAILY_STORAGE_KEY,
  daysBetweenDateStrings,
  getDailySummary,
  recordDailyCompletion,
} from '../../src/utils/dailyStorage';
import { formatShareCard } from '../../src/utils/shareCard';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    key(i: number) {
      return [...store.keys()][i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
  };
}

describe('Phase 3A — Daily Solo deterministic seed & persistence', () => {
  it('generates identical watershed board, bag, and grants for the same YYYY-MM-DD seed', () => {
    const a = createNewGame('daily', { dailyDate: '2026-12-25' });
    const b = createNewGame('daily', { dailyDate: '2026-12-25' });

    expect(a.tier).toBe('watershed');
    expect(a.boardA.hexes.length).toBe(37);
    expect(a.primaryLockKey).toBe(b.primaryLockKey);
    expect(a.boardA.grid).toEqual(b.boardA.grid);
    expect(a.handYou).toEqual(b.handYou);
    expect(a.bagA).toEqual(b.bagA);
    expect(a.grants.map((g) => g.id)).toEqual(b.grants.map((g) => g.id));
  });

  it('generates distinct maps for different daily dates', () => {
    const m1 = generateMirroredMap('watershed', '2026-12-25');
    const m2 = generateMirroredMap('watershed', '2026-12-26');
    expect(m1.seedMap).not.toEqual(m2.seedMap);
  });

  it('tracks best score and streak accurately in localStorage', () => {
    const storage = createMemoryStorage();
    expect(daysBetweenDateStrings('2026-12-24', '2026-12-25')).toBe(1);
    expect(daysBetweenDateStrings('2026-12-24', '2026-12-26')).toBe(2);

    // Day 1 completion -> streak 1
    recordDailyCompletion('2026-12-24', { total: 170, sH: 12, sB: 10, sT: 8 }, 'BRONZE PASS', storage);
    expect(getDailySummary('2026-12-24', storage)).toEqual({
      completedToday: true,
      bestToday: 170,
      currentStreak: 1,
      longestStreak: 1,
    });

    // Same-day replay with higher score -> updates bestVP, streak stays 1
    recordDailyCompletion('2026-12-24', { total: 205, sH: 14, sB: 12, sT: 10 }, 'SILVER SKILLED', storage);
    expect(getDailySummary('2026-12-24', storage).bestToday).toBe(205);
    expect(getDailySummary('2026-12-24', storage).currentStreak).toBe(1);

    // Same-day replay with lower score -> retains 205 bestVP
    recordDailyCompletion('2026-12-24', { total: 150, sH: 10, sB: 10, sT: 8 }, 'KEEP RESTORING', storage);
    expect(getDailySummary('2026-12-24', storage).bestToday).toBe(205);

    // Consecutive day -> streak 2
    recordDailyCompletion('2026-12-25', { total: 225, sH: 15, sB: 14, sT: 12 }, 'GOLD MASTER', storage);
    expect(getDailySummary('2026-12-25', storage).currentStreak).toBe(2);
    expect(getDailySummary('2026-12-25', storage).longestStreak).toBe(2);

    // Skipped day -> streak resets to 1, longest stays 2
    recordDailyCompletion('2026-12-27', { total: 190, sH: 12, sB: 11, sT: 9 }, 'BRONZE PASS', storage);
    expect(getDailySummary('2026-12-27', storage).currentStreak).toBe(1);
    expect(getDailySummary('2026-12-27', storage).longestStreak).toBe(2);

    expect(storage.getItem(DAILY_STORAGE_KEY)).toBeTruthy();
  });

  it('formats a compact spoiler-free shareable score card', () => {
    const g = createNewGame('daily', { dailyDate: '2026-12-25' });
    const sc = { ...scoreBoard(g.boardA, 0, true), total: 198, sH: 12, sB: 10, sT: 8, dBalance: 12, dLocks: 6, locksDone: 1 };
    const text = formatShareCard(g, sc, 'SILVER SKILLED', 3);

    expect(text).toContain('2026-12-25');
    expect(text).toContain('Daily Solo');
    expect(text).toContain('198 VP');
    expect(text).toContain('SILVER SKILLED');
    expect(text).toContain('Water');
    expect(text).toContain('Nature');
    expect(text).toContain('Tech');
    expect(text).toContain('Streak: 3 days');
    // Spoiler-free: no axial hex coordinates or tile IDs
    expect(text).not.toMatch(/COM-|SCA-|TER-|HAZ-/);
  });
});
