export interface DailyEntry {
  bestVP: number;
  medal: string;
  sH: number;
  sB: number;
  sT: number;
  completedAt: string;
}

export interface DailyStorageData {
  completedDates: Record<string, DailyEntry>;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
}

export const DAILY_STORAGE_KEY = 'ecotone_daily_v1';

export function emptyDailyStorage(): DailyStorageData {
  return {
    completedDates: {},
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedDate: null,
  };
}

function getStorage(custom?: Storage): Storage | null {
  if (custom) return custom;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadDailyStorage(custom?: Storage): DailyStorageData {
  const storage = getStorage(custom);
  if (!storage) return emptyDailyStorage();
  try {
    const raw = storage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return emptyDailyStorage();
    const parsed = JSON.parse(raw) as Partial<DailyStorageData>;
    return {
      completedDates: parsed.completedDates && typeof parsed.completedDates === 'object' ? parsed.completedDates : {},
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      longestStreak: typeof parsed.longestStreak === 'number' ? parsed.longestStreak : 0,
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
    };
  } catch {
    return emptyDailyStorage();
  }
}

export function daysBetweenDateStrings(fromDate: string, toDate: string): number {
  const [fy, fm, fd] = fromDate.split('-').map(Number);
  const [ty, tm, td] = toDate.split('-').map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

export function recordDailyCompletion(
  dateStr: string,
  score: { total: number; sH: number; sB: number; sT: number },
  medal: string,
  custom?: Storage,
): DailyStorageData {
  const data = loadDailyStorage(custom);
  const prev = data.completedDates[dateStr];
  const nowIso = new Date().toISOString();

  if (!prev || score.total > prev.bestVP) {
    data.completedDates[dateStr] = {
      bestVP: score.total,
      medal,
      sH: score.sH,
      sB: score.sB,
      sT: score.sT,
      completedAt: nowIso,
    };
  }

  if (data.lastCompletedDate === dateStr) {
    // Same-day replay keeps streak unchanged
  } else if (data.lastCompletedDate && daysBetweenDateStrings(data.lastCompletedDate, dateStr) === 1) {
    data.currentStreak += 1;
    data.lastCompletedDate = dateStr;
  } else if (!data.lastCompletedDate || daysBetweenDateStrings(data.lastCompletedDate, dateStr) > 1) {
    data.currentStreak = 1;
    data.lastCompletedDate = dateStr;
  }

  if (data.currentStreak > data.longestStreak) {
    data.longestStreak = data.currentStreak;
  }

  const storage = getStorage(custom);
  if (storage) {
    try {
      storage.setItem(DAILY_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota/security errors
    }
  }

  return data;
}

export function getDailySummary(
  todayStr: string,
  custom?: Storage,
): { completedToday: boolean; bestToday: number | null; currentStreak: number; longestStreak: number } {
  const data = loadDailyStorage(custom);
  const todayEntry = data.completedDates[todayStr];
  return {
    completedToday: Boolean(todayEntry),
    bestToday: todayEntry ? todayEntry.bestVP : null,
    currentStreak: data.currentStreak,
    longestStreak: data.longestStreak,
  };
}
