import {
  MODE_CONFIG,
  RESEARCH_NODES,
  type GameMode,
  type GameState,
  type ScoreBreakdown,
} from '../contracts';
import { PillarGlyph } from './JournalOrnament';

interface TopBarProps {
  state: GameState;
  scoreA: ScoreBreakdown;
  scoreB: ScoreBreakdown;
  dailyCompleted?: boolean;
  onOpenMenu: () => void;
  onOpenScoreCompare: () => void;
}

const MODE_SHORT: Record<GameMode, string> = {
  site: 'Site',
  watershed: 'Water',
  daily: 'Daily',
  basin: 'Basin',
};

export function TopBar({
  state,
  scoreA,
  scoreB,
  dailyCompleted = false,
  onOpenMenu,
  onOpenScoreCompare,
}: TopBarProps) {
  let escrowed = 0;
  if (state.staged && state.staged.type === 'BUY') {
    escrowed += state.staged.cost + (state.staged.accelerate ? 3 : 0);
  }
  if (state.partnerGhost && state.partnerGhost.type === 'BUY') {
    escrowed += state.partnerGhost.cost;
  }
  if (state.research?.stagedA) {
    escrowed += RESEARCH_NODES[state.research.stagedA].costPerTurn;
  }

  const isDaily = state.mode === 'daily';
  const goldTarget = MODE_CONFIG[state.mode].medals[2];

  return (
    <header
      id="zoneTopBar"
      className="shrink-0 border-b-2 border-[#162E1F] bg-gradient-to-b from-[#2A5339] to-[#21422D] px-2 py-1.5 text-[#FDFBF6] shadow-sm"
    >
      <div id="zoneHudRow" className="flex min-h-[30px] items-center justify-between gap-1 text-[11px]">
        {/* Menu & Active Mode pill */}
        <button
          id="btnMenu"
          type="button"
          onClick={onOpenMenu}
          aria-label="Open match menu"
          title="Menu, Modes & Settings"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#FDFBF6]/30 bg-[#FDFBF6]/12 px-2 py-1 font-serif text-[11.5px] font-bold tracking-wide text-[#FDFBF6] transition-colors hover:bg-[#FDFBF6]/22 active:translate-y-px"
        >
          <PillarGlyph kind="menu" size={13} />
          <span>
            {MODE_SHORT[state.mode]}
            {isDaily && dailyCompleted ? ' ✓' : ''}
          </span>
          {state.kidsMode && (
            <span
              className="h-2 w-2 rounded-full bg-[#E5A93C] ring-1 ring-[#162E1F]"
              title="Kids Mode ON"
            />
          )}
        </button>

        {/* Turn Counter */}
        <span
          id="hudTurn"
          className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#FDFBF6]/25 bg-[#193323]/75 px-1.5 py-1 text-[10.5px] font-bold text-[#F6F2E8] tabular-nums"
        >
          {state.over ? 'Done' : `T${state.turn}/${state.maxTurns}`}
        </span>

        {/* Live Scores (tap either to diagnose) */}
        <div className="flex min-w-0 items-center gap-1">
          <button
            id="hudScore"
            type="button"
            onClick={onOpenScoreCompare}
            title={state.kidsMode ? 'Tap to see how your Points add up' : 'Tap for live score breakdown'}
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#88B88D] bg-eco-bioSoft px-1.5 py-1 text-[10.5px] font-extrabold text-eco-primary shadow-sm hover:bg-eco-meadow active:translate-y-px tabular-nums"
          >
            {`You ${scoreA.total}`}
          </button>
          {isDaily ? (
            <span
              id="hudDailyGoal"
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#DFB968] bg-eco-techSoft px-1.5 py-1 text-[10.5px] font-extrabold text-[#7A500D] tabular-nums"
            >
              {`Gold ${goldTarget}`}
            </span>
          ) : (
            <button
              id="hudRival"
              type="button"
              onClick={onOpenScoreCompare}
              title={state.kidsMode ? 'Tap to compare with the Other Team' : 'Tap to see why Rival has this score'}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#D49F6E] bg-eco-hazardSoft px-1.5 py-1 text-[10.5px] font-extrabold text-[#8A3B08] shadow-sm hover:bg-[#EED9B7] active:translate-y-px tabular-nums"
            >
              {`${state.kidsMode ? 'Other' : 'Rival'} ${scoreB.total} ▾`}
            </button>
          )}
        </div>

        {/* Shared Team Credits / Coins */}
        <span
          id="hudCredits"
          title={state.kidsMode ? 'Shared Team Coins' : 'Shared Eco-Credits'}
          className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md border border-[#8FC0CB] bg-eco-hydroSoft px-1.5 py-1 text-[10.5px] font-extrabold text-eco-hydro tabular-nums"
        >
          <PillarGlyph kind="coin" size={12} />
          <span>{state.creditsA}</span>
          {escrowed > 0 ? (
            <span className="text-[9.5px] font-extrabold text-[#B45309]">{`(-${escrowed})`}</span>
          ) : (
            !state.kidsMode && <span className="text-[9.5px] font-bold opacity-80">Cr</span>
          )}
        </span>
      </div>
    </header>
  );
}
