import type { GameState, ScoreBreakdown } from '../contracts';
import { PillarGlyph } from './JournalOrnament';

interface HudPanelProps {
  state: GameState;
  scoreA: ScoreBreakdown;
  onOpenScoreCompare: () => void;
}

export function HudPanel({ state, scoreA, onOpenScoreCompare }: HudPanelProps) {
  const maxP = Math.max(12, scoreA.sH, scoreA.sB, scoreA.sT);

  return (
    <section
      id="zonePillarRow"
      className="flex shrink-0 items-center gap-1.5 border-b border-[#C9BFA9] bg-eco-surface/95 px-2 py-1 text-[10px] text-eco-ink"
    >
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <PillarGlyph kind="H" size={11} />
        <span className="hidden font-extrabold text-eco-hydro min-[360px]:inline">W</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
          <div
            id="barH"
            className="h-full rounded-full bg-eco-hydro transition-all duration-300"
            style={{ width: `${Math.min(100, (scoreA.sH / maxP) * 100)}%` }}
          />
        </div>
        <span id="valH" className="min-w-[14px] text-right font-bold text-eco-ink tabular-nums">
          {scoreA.sH}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1">
        <PillarGlyph kind="B" size={11} />
        <span className="hidden font-extrabold text-eco-bio min-[360px]:inline">N</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
          <div
            id="barB"
            className="h-full rounded-full bg-eco-bio transition-all duration-300"
            style={{ width: `${Math.min(100, (scoreA.sB / maxP) * 100)}%` }}
          />
        </div>
        <span id="valB" className="min-w-[14px] text-right font-bold text-eco-ink tabular-nums">
          {scoreA.sB}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1">
        <PillarGlyph kind="T" size={11} />
        <span className="hidden font-extrabold text-[#9A6814] min-[360px]:inline">T</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
          <div
            id="barT"
            className="h-full rounded-full bg-eco-tech transition-all duration-300"
            style={{ width: `${Math.min(100, (scoreA.sT / maxP) * 100)}%` }}
          />
        </div>
        <span id="valT" className="min-w-[14px] text-right font-bold text-eco-ink tabular-nums">
          {scoreA.sT}
        </span>
      </div>

      <button
        id="valBal"
        type="button"
        onClick={onOpenScoreCompare}
        title={state.kidsMode ? 'Bonus points for keeping all 3 bars even!' : '1.5x your lowest bar!'}
        className="token-btn shrink-0 whitespace-nowrap rounded-full border border-[#A8C496] bg-eco-meadow px-2 py-0.5 text-[10px] font-extrabold text-eco-primary hover:bg-[#CDE0BE] tabular-nums"
      >
        {state.kidsMode ? `Even +${scoreA.dBalance}` : `Bal +${scoreA.dBalance}`}
      </button>
    </section>
  );
}
