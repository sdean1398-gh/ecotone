import {
  CONTRACTS_V2,
  MODE_CONFIG,
  RESEARCH_NODE_ORDER,
  type GameState,
  type GrantDef,
  type ScoreBreakdown,
} from '../contracts';
import { curUnit, ptUnit } from '../utils/labels';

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
    escrowed += state.research.stagedA.endsWith('2') ? 7 : state.research.stagedA.endsWith('1') ? 10 : 6;
  }

  const maxP = Math.max(12, scoreA.sH, scoreA.sB, scoreA.sT);
  const goldTarget = MODE_CONFIG[state.mode].medals[2];
  const isDaily = state.mode === 'daily';

  const doneResearchCount = state.research
    ? RESEARCH_NODE_ORDER.filter((id) => state.research!.nodesA[id].completedTurn !== null).length
    : 0;

  return (
    <section className="flex flex-col gap-1.5 border-b border-slate-300 bg-white px-2.5 py-1.5">
      {/* Row 1: Turn, You VP, Rival/Daily Goal, Credits */}
      <div id="zoneHudRow" className="flex items-center justify-between gap-1 text-[11.5px]">
        <span
          id="hudTurn"
          className="inline-flex items-center rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 font-bold tabular-nums"
        >
          {state.over ? 'Done' : `Turn ${state.turn}/${state.maxTurns}`}
        </span>
        <button
          id="hudScore"
          type="button"
          onClick={onOpenScoreCompare}
          title="Tap for live score breakdown"
          className="inline-flex items-center rounded-md border border-green-300 bg-green-50 px-2 py-0.5 font-bold text-eco-primary hover:bg-green-100 tabular-nums"
        >
          {`You: ${scoreA.total} ${ptUnit(state.kidsMode)} ▾`}
        </button>
        {isDaily ? (
          <span
            id="hudDailyGoal"
            className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-bold text-amber-900 tabular-nums"
          >
            {`Gold: ${goldTarget}`}
          </span>
        ) : (
          <button
            id="hudRival"
            type="button"
            onClick={onOpenScoreCompare}
            title="Tap to see why Rival has this score"
            className="inline-flex items-center rounded-md border border-orange-300 bg-orange-50 px-2 py-0.5 font-bold text-orange-900 hover:bg-orange-100 tabular-nums"
          >
            {`${state.kidsMode ? 'Other' : 'Rival'}: ${scoreB.total} ▾`}
          </button>
        )}
        <span
          id="hudCredits"
          className="inline-flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 font-bold text-eco-hydro tabular-nums"
        >
          <span>{`${state.creditsA} ${curUnit(state.kidsMode)}`}</span>
          {escrowed > 0 && <span className="text-[10.5px] font-extrabold text-amber-600">{`(-${escrowed})`}</span>}
        </span>
      </div>

      {/* Row 2: 3-Pillar Balance Bars */}
      <div id="zonePillarRow" className="flex items-center gap-1.5 text-[10px]">
        <div className="flex flex-1 items-center gap-1">
          <span className="font-extrabold text-sky-700">Water</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              id="barH"
              className="h-full rounded-full bg-eco-hydro transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sH / maxP) * 100)}%` }}
            />
          </div>
          <span id="valH" className="font-bold tabular-nums">{scoreA.sH}</span>
        </div>
        <div className="flex flex-1 items-center gap-1">
          <span className="font-extrabold text-green-700">Nature</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              id="barB"
              className="h-full rounded-full bg-green-600 transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sB / maxP) * 100)}%` }}
            />
          </div>
          <span id="valB" className="font-bold tabular-nums">{scoreA.sB}</span>
        </div>
        <div className="flex flex-1 items-center gap-1">
          <span className="font-extrabold text-slate-700">Tech</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              id="barT"
              className="h-full rounded-full bg-eco-tech transition-all duration-300"
              style={{ width: `${Math.min(100, (scoreA.sT / maxP) * 100)}%` }}
            />
          </div>
          <span id="valT" className="font-bold tabular-nums">{scoreA.sT}</span>
        </div>
        <button
          id="valBal"
          type="button"
          onClick={onOpenScoreCompare}
          title="1.5x your lowest bar!"
          className="whitespace-nowrap rounded-full bg-eco-primarySoft px-2 py-0.5 text-[10px] font-extrabold text-eco-primary hover:bg-green-200 tabular-nums"
        >
          {state.kidsMode ? `Even +${scoreA.dBalance}` : `Bal +${scoreA.dBalance}`}
        </button>
      </div>

      {/* Row 3: Live Move Preview or Last-Turn Breakdown */}
      <div
        id="scoreFeed"
        className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[10.5px] leading-tight ${
          preview
            ? 'border-blue-300 bg-blue-50 font-bold text-blue-900'
            : 'border-green-200 bg-green-50 text-green-900'
        }`}
      >
        <span id="scoreFeedText">{preview ? preview.text : state.lastTurnSummary}</span>
        {isDaily && state.dailyDate && !preview && (
          <span className="shrink-0 rounded bg-white/80 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-800">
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
              className="min-w-[116px] flex-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-left text-[10px] hover:border-eco-primary"
            >
              <div className="flex justify-between font-bold">
                <span className="truncate pr-1">{gr.name}</span>
                <span className="shrink-0 text-amber-700">{`+${gr.vp}`}</span>
              </div>
              <div className="truncate text-[9px] text-slate-600">{gr.desc}</div>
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
            className="flex flex-1 items-center justify-between rounded-md border border-indigo-300 bg-indigo-50 px-2 py-1 text-[10.5px] font-bold text-indigo-900 hover:bg-indigo-100"
          >
            <span>{`Lab: ${doneResearchCount}/9`}</span>
            <span className="rounded bg-indigo-200 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-950">
              {state.research.stagedA ? `Queued: ${state.research.stagedA}` : 'Research Tree'}
            </span>
          </button>
          <button
            id="btnOpenContracts"
            type="button"
            onClick={onOpenContracts}
            className={`flex flex-1 items-center justify-between rounded-md border px-2 py-1 text-[10.5px] font-bold ${
              state.contracts.activeA
                ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100'
                : state.turn <= state.contracts.freezeUntilA
                  ? 'border-red-300 bg-red-50 text-red-900'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            {state.contracts.activeA ? (
              <>
                <span className="truncate pr-1">
                  {CONTRACTS_V2[state.contracts.activeA.id].name}
                </span>
                <span className="shrink-0 rounded bg-amber-200 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-950 tabular-nums">
                  {`${Math.max(0, state.contracts.activeA.deadlineTurn - state.turn + 1)}t left`}
                </span>
              </>
            ) : state.turn <= state.contracts.freezeUntilA ? (
              <span>{`Grant Freeze (${state.contracts.freezeUntilA - state.turn + 1}t)`}</span>
            ) : (
              <>
                <span>Contracts</span>
                <span className="rounded bg-emerald-200 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-950">
                  Sign +Cr
                </span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
