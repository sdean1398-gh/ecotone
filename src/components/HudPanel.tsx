import {
  MODE_CONFIG,
  RESEARCH_NODE_ORDER,
  RESEARCH_NODES,
  type GameState,
  type GrantDef,
  type ScoreBreakdown,
} from '../contracts';
import { cName, curUnit, ptUnit, rName } from '../utils/labels';
import { PillarGlyph } from './JournalOrnament';

interface HudPanelProps {
  state: GameState;
  scoreA: ScoreBreakdown;
  scoreB: ScoreBreakdown;
  preview: { tot: number; text: string } | null;
  onOpenScoreCompare: () => void;
  onGrantClick: (gr: GrantDef) => void;
  onOpenResearch?: () => void;
  onOpenContracts?: () => void;
}

export function HudPanel({
  state,
  scoreA,
  scoreB,
  preview,
  onOpenScoreCompare,
  onGrantClick,
  onOpenResearch,
  onOpenContracts,
}: HudPanelProps) {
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

  const maxP = Math.max(12, scoreA.sH, scoreA.sB, scoreA.sT);
  const goldTarget = MODE_CONFIG[state.mode].medals[2];
  const isDaily = state.mode === 'daily';

  const doneResearchCount = state.research
    ? RESEARCH_NODE_ORDER.filter((id) => state.research!.nodesA[id].completedTurn !== null).length
    : 0;

  return (
    <section className="flex flex-col gap-1.5 border-b border-[#C9BFA9] bg-eco-surface/95 px-2.5 py-1.5 text-eco-ink">
      {/* Row 1: Turn, You VP, Rival/Daily Goal, Credits */}
      <div id="zoneHudRow" className="flex items-center justify-between gap-1 text-[11.5px]">
        <span
          id="hudTurn"
          className="inline-flex items-center rounded-md border border-eco-border bg-eco-bg px-2 py-0.5 font-bold text-eco-ink tabular-nums"
        >
          {state.over ? 'Done' : `Turn ${state.turn}/${state.maxTurns}`}
        </span>
        <button
          id="hudScore"
          type="button"
          onClick={onOpenScoreCompare}
          title={state.kidsMode ? 'Tap to see how your Points add up' : 'Tap for live score breakdown'}
          className="token-btn inline-flex items-center rounded-md border border-[#88B88D] bg-eco-bioSoft px-2 py-0.5 font-bold text-eco-primary hover:bg-eco-meadow tabular-nums"
        >
          {`You: ${scoreA.total} ${ptUnit(state.kidsMode)} ▾`}
        </button>
        {isDaily ? (
          <span
            id="hudDailyGoal"
            className="inline-flex items-center rounded-md border border-[#DFB968] bg-eco-techSoft px-2 py-0.5 font-bold text-[#7A500D] tabular-nums"
          >
            {`Gold: ${goldTarget}`}
          </span>
        ) : (
          <button
            id="hudRival"
            type="button"
            onClick={onOpenScoreCompare}
            title={state.kidsMode ? 'Tap to compare with the Other Team' : 'Tap to see why Rival has this score'}
            className="token-btn inline-flex items-center rounded-md border border-[#D49F6E] bg-eco-hazardSoft px-2 py-0.5 font-bold text-[#8A3B08] hover:bg-[#EED9B7] tabular-nums"
          >
            {`${state.kidsMode ? 'Other' : 'Rival'}: ${scoreB.total} ▾`}
          </button>
        )}
        <span
          id="hudCredits"
          className="inline-flex items-center gap-1 rounded-md border border-[#8FC0CB] bg-eco-hydroSoft px-2 py-0.5 font-bold text-eco-hydro tabular-nums"
        >
          <PillarGlyph kind="coin" size={12} />
          <span>{`${state.creditsA} ${curUnit(state.kidsMode)}`}</span>
          {escrowed > 0 && <span className="text-[10.5px] font-extrabold text-[#B45309]">{`(-${escrowed})`}</span>}
        </span>
      </div>

      {/* Row 2: 3-Pillar Balance Bars */}
      <div id="zonePillarRow" className="flex items-center gap-1.5 text-[10px]">
        <div className="flex flex-1 items-center gap-1">
          <PillarGlyph kind="H" size={11} />
          <span className="font-extrabold text-eco-hydro">Water</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
            <div
              id="barH"
              className="h-full rounded-full bg-eco-hydro transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sH / maxP) * 100)}%` }}
            />
          </div>
          <span id="valH" className="font-bold text-eco-ink tabular-nums">{scoreA.sH}</span>
        </div>
        <div className="flex flex-1 items-center gap-1">
          <PillarGlyph kind="B" size={11} />
          <span className="font-extrabold text-eco-bio">Nature</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
            <div
              id="barB"
              className="h-full rounded-full bg-eco-bio transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sB / maxP) * 100)}%` }}
            />
          </div>
          <span id="valB" className="font-bold text-eco-ink tabular-nums">{scoreA.sB}</span>
        </div>
        <div className="flex flex-1 items-center gap-1">
          <PillarGlyph kind="T" size={11} />
          <span className="font-extrabold text-[#9A6814]">Tech</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#D5CCB6] bg-[#EAE2D0]">
            <div
              id="barT"
              className="h-full rounded-full bg-eco-tech transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sT / maxP) * 100)}%` }}
            />
          </div>
          <span id="valT" className="font-bold text-eco-ink tabular-nums">{scoreA.sT}</span>
        </div>
        <button
          id="valBal"
          type="button"
          onClick={onOpenScoreCompare}
          title={state.kidsMode ? 'Bonus points for keeping all 3 bars even!' : '1.5x your lowest bar!'}
          className="token-btn whitespace-nowrap rounded-full border border-[#A8C496] bg-eco-meadow px-2 py-0.5 text-[10px] font-extrabold text-eco-primary hover:bg-[#CDE0BE] tabular-nums"
        >
          {state.kidsMode ? `Even +${scoreA.dBalance}` : `Bal +${scoreA.dBalance}`}
        </button>
      </div>

      {/* Row 3: Live Move Preview or Last-Turn Breakdown */}
      <div
        id="scoreFeed"
        className={`flex items-center justify-between gap-1.5 rounded-md border border-l-[3px] px-2 py-1 text-[10.5px] leading-tight ${
          preview
            ? 'border-[#8FB6D9] border-l-[#1F7A8C] bg-[#EDF4FA] font-bold text-[#1E4B78]'
            : 'border-[#C4D5B8] border-l-[#264B34] bg-eco-bioSoft text-eco-primary'
        }`}
      >
        <span id="scoreFeedText">{preview ? preview.text : state.lastTurnSummary}</span>
        {isDaily && state.dailyDate && !preview && (
          <span className="shrink-0 rounded border border-eco-border bg-eco-surface px-1.5 py-0.5 text-[9.5px] font-bold text-eco-hydro">
            {state.dailyDate}
          </span>
        )}
      </div>

      {/* Row 4: Watershed / Basin Public Grants Strip */}
      {state.tier !== 'site' && state.grants.length > 0 && (
        <div id="grantsRow" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {state.grants.map((gr) => (
            <button
              key={gr.id}
              type="button"
              data-gid={gr.id}
              onClick={() => onGrantClick(gr)}
              className="grant-ticket min-w-[116px] flex-1 rounded-md border border-[#D4C9B2] bg-eco-bg px-2 py-1 text-left text-[10px] hover:border-eco-primary"
            >
              <div className="flex justify-between font-bold text-eco-ink">
                <span className="truncate pr-1">{gr.name}</span>
                <span className="shrink-0 text-[#9A6814]">{`+${gr.vp}`}</span>
              </div>
              <div className="truncate text-[9px] text-eco-muted">{gr.desc}</div>
            </button>
          ))}
        </div>
      )}

      {/* Row 5: Basin Lab & Contracts Strip */}
      {state.tier === 'basin' && state.research && state.contracts && (
        <div className="flex gap-1.5">
          <button
            id="btnOpenResearch"
            type="button"
            onClick={onOpenResearch}
            title={state.kidsMode ? 'Open Team Science Lab' : 'Open Parallel Team Lab'}
            className="token-btn flex flex-1 items-center justify-between gap-1 rounded-md border border-[#8FC0CB] bg-eco-hydroSoft px-2 py-1 text-[10.5px] font-bold text-[#145360] hover:bg-[#D4E9EE]"
          >
            <span className="inline-flex items-center gap-1">
              <PillarGlyph kind="flask" size={12} />
              <span>{`Lab: ${doneResearchCount}/9`}</span>
            </span>
            <span className="rounded bg-[#C2E0E7] px-1.5 py-0.5 text-[9px] font-extrabold text-[#124854]">
              {state.research.stagedA
                ? `${state.kidsMode ? 'Picked' : 'Queued'}: ${state.kidsMode ? rName(state.research.stagedA, true) : state.research.stagedA}`
                : state.kidsMode
                  ? 'Science Lab'
                  : 'Research Tree'}
            </span>
          </button>
          <button
            id="btnOpenContracts"
            type="button"
            onClick={onOpenContracts}
            title={state.kidsMode ? 'Open Bonus Missions' : 'Open Strings-Attached Contracts'}
            className={`token-btn flex flex-1 items-center justify-between gap-1 rounded-md border px-2 py-1 text-[10.5px] font-bold ${
              state.contracts.activeA
                ? 'border-[#DFB968] bg-eco-techSoft text-[#7A500D] hover:bg-[#F5E6C4]'
                : state.turn <= state.contracts.freezeUntilA
                  ? 'border-[#D9A77A] bg-eco-hazardSoft text-[#8A3B08]'
                  : 'border-[#96C09A] bg-eco-bioSoft text-eco-primary hover:bg-eco-meadow'
            }`}
          >
            {state.contracts.activeA ? (
              <>
                <span className="inline-flex min-w-0 items-center gap-1 truncate pr-1">
                  <PillarGlyph kind="scroll" size={12} />
                  <span className="truncate">{cName(state.contracts.activeA.id, state.kidsMode)}</span>
                </span>
                <span className="shrink-0 rounded bg-[#F1DBA6] px-1.5 py-0.5 text-[9px] font-extrabold text-[#6E4609] tabular-nums">
                  {`${Math.max(0, state.contracts.activeA.deadlineTurn - state.turn + 1)}t left`}
                </span>
              </>
            ) : state.turn <= state.contracts.freezeUntilA ? (
              <span>{`${state.kidsMode ? 'Pause' : 'Grant Freeze'} (${state.contracts.freezeUntilA - state.turn + 1}t)`}</span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <PillarGlyph kind="scroll" size={12} />
                  <span>{state.kidsMode ? 'Missions' : 'Contracts'}</span>
                </span>
                <span className="rounded bg-[#CBE0C5] px-1.5 py-0.5 text-[9px] font-extrabold text-eco-primary">
                  {state.kidsMode ? 'Get Coins' : 'Sign +Cr'}
                </span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
