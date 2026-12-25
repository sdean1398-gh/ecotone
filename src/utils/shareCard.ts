import { MODE_CONFIG, type GameState, type ScoreBreakdown } from '../contracts';
import { getTodayDateString } from '../engine/rng';

function pillarBar(val: number, maxRef: number, fillChar: string): string {
  const width = 5;
  const filled = maxRef > 0 ? Math.max(0, Math.min(width, Math.round((val / maxRef) * width))) : 0;
  return fillChar.repeat(filled) + '⬜'.repeat(width - filled);
}

/**
 * Generates a compact, spoiler-free restoration summary card suitable for clipboard sharing.
 * Intentionally omits coordinates, tile placements, and bag order.
 */
export function formatShareCard(
  state: GameState,
  score: ScoreBreakdown,
  medal: string,
  dailyStreak = 0,
): string {
  const dateStr = state.dailyDate ?? getTodayDateString();
  const modeLabel = MODE_CONFIG[state.mode].label;
  const maxRef = Math.max(10, score.sH, score.sB, score.sT);
  const lines: string[] = [
    `ECOTONE · ${modeLabel} (${dateStr})`,
    `Score: ${score.total} VP — ${medal}`,
    `Water  ${pillarBar(score.sH, maxRef, '🟦')} ${score.sH}`,
    `Nature ${pillarBar(score.sB, maxRef, '🟩')} ${score.sB}`,
    `Tech   ${pillarBar(score.sT, maxRef, '⬛')} ${score.sT}`,
    `Balance +${score.dBalance} | Locks +${score.dLocks} (${score.locksDone})`,
  ];
  if (state.mode === 'daily' && dailyStreak > 0) {
    lines.push(`Streak: ${dailyStreak} day${dailyStreak === 1 ? '' : 's'}`);
  }
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}
