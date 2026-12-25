import { PILLAR_NAME, TILES, type GameState, type Pillar } from '../contracts';
import { effectiveBuildTurns } from '../engine/research';
import { liquidationValue } from '../engine/scoring';
import { curUnit, tShort } from '../utils/labels';
import { TileIcon } from './TileIcon';

interface HandTrayProps {
  state: GameState;
  onSelectHand: (idx: number) => void;
  onLiquidate: () => void;
  onTutor: () => void;
  onUndo: () => void;
  onCommit: () => void;
  onReset: () => void;
  onToggleAccelerate?: () => void;
}

const CARD_STYLE: Record<Pillar, string> = {
  H: 'border-sky-300 bg-gradient-to-b from-sky-50 to-white',
  B: 'border-green-300 bg-gradient-to-b from-green-50 to-white',
  T: 'border-slate-300 bg-gradient-to-b from-slate-100 to-white',
  HAZ: 'border-amber-300 bg-amber-50',
};

const BADGE_STYLE: Record<Pillar, string> = {
  H: 'bg-sky-100 text-sky-800',
  B: 'bg-green-100 text-green-800',
  T: 'bg-slate-200 text-slate-800',
  HAZ: 'bg-amber-100 text-amber-800',
};

export function HandTray({
  state,
  onSelectHand,
  onLiquidate,
  onTutor,
  onUndo,
  onCommit,
  onReset,
  onToggleAccelerate,
}: HandTrayProps) {
  const lock = state.focusedLockKey ? state.boardA.locks[state.focusedLockKey] : null;
  const canLiq = state.selected?.source === 'HAND' && !state.over;
  const liqVal =
    state.selected?.source === 'HAND'
      ? liquidationValue(state.handYou[state.selected.idx])
      : 0;
  const isStagedLiq = state.staged?.type === 'LIQ';

  const stagedIs3Turn =
    state.tier !== 'site' &&
    state.staged &&
    state.staged.type !== 'LIQ' &&
    effectiveBuildTurns(state.tier, state.staged.tid, state.research, 'A', false) === 3;
  const canAffordAccel =
    stagedIs3Turn &&
    state.creditsA + 1 - (state.staged?.type === 'BUY' ? state.staged.cost : 0) >= 3;

  return (
    <section id="zoneHandWrap" className="flex flex-col gap-1.5 bg-slate-50 px-2.5 pb-2.5 pt-1.5">
      <div id="handRow" className="grid grid-cols-[repeat(4,1fr)_58px] gap-1.5">
        {state.handYou.map((ht, idx) => {
          const td = TILES[ht.tid];
          const isSel = state.selected?.source === 'HAND' && state.selected.idx === idx;
          const isStaged =
            state.staged &&
            (state.staged.type === 'HAND' || state.staged.type === 'LIQ') &&
            state.staged.idx === idx;
          const isMatch = Boolean(lock && lock.legal.includes(ht.tid));
          const dimmed = Boolean(lock && !isMatch);
          const bt = effectiveBuildTurns(state.tier, ht.tid, state.research, 'A', false);

          return (
            <button
              key={`${ht.tid}-${idx}`}
              type="button"
              data-hand={idx}
              onClick={() => onSelectHand(idx)}
              className={`flex min-h-[78px] flex-col items-center justify-between rounded-xl border-2 px-1 py-1 transition ${CARD_STYLE[td.pillar]} ${
                isSel
                  ? '-translate-y-1 border-eco-primary shadow-md'
                  : ''
              } ${isStaged ? 'border-dashed opacity-50' : ''} ${
                isMatch ? 'ring-2 ring-amber-400' : ''
              } ${dimmed ? 'opacity-35' : ''}`}
            >
              <span
                className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide ${BADGE_STYLE[td.pillar]}`}
              >
                {PILLAR_NAME[td.pillar]}
              </span>
              <TileIcon tid={ht.tid} size={26} />
              <div className="text-center text-[9.5px] font-extrabold leading-tight text-slate-900">
                {tShort(ht.tid, state.kidsMode)}
              </div>
              <div className="text-[8.5px] font-bold text-slate-600 tabular-nums">
                {`+${td.vp} pts · ${bt}t`}
              </div>
            </button>
          );
        })}

        <button
          id="btnLiq"
          type="button"
          disabled={!canLiq && !isStagedLiq}
          onClick={onLiquidate}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-1 text-center text-[9px] font-extrabold transition ${
            isStagedLiq
              ? 'border-solid border-amber-600 bg-amber-500 text-white'
              : 'border-amber-600 bg-amber-50 text-amber-900 hover:bg-amber-100'
          } ${!canLiq && !isStagedLiq ? 'cursor-not-allowed opacity-40' : ''}`}
        >
          <span>{state.kidsMode ? 'TRADE' : 'SELL'}</span>
          <span className="tabular-nums">
            {canLiq ? `+${liqVal} ${curUnit(state.kidsMode)}` : '+2/+4'}
          </span>
        </button>
      </div>

      {/* Optional +3 Cr build timer acceleration toggle for 3-turn tiles */}
      {stagedIs3Turn && state.staged && state.staged.type !== 'LIQ' && onToggleAccelerate && (
        <button
          id="btnAccelerate"
          type="button"
          disabled={!canAffordAccel && !state.staged.accelerate}
          onClick={onToggleAccelerate}
          className={`w-full rounded-lg border px-2.5 py-1 text-[10.5px] font-bold transition ${
            state.staged.accelerate
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 disabled:opacity-45'
          }`}
        >
          {state.staged.accelerate
            ? '⚡ Accelerated (3t → 2t, −3 Cr applied on Lock In)'
            : '⚡ Speed Up Build (3t → 2t for +3 Cr)'}
        </button>
      )}

      {/* Primary Action Row */}
      <div className="flex items-center gap-1.5">
        <button
          id="btnTutor"
          type="button"
          disabled={state.over || state.scout}
          onClick={onTutor}
          className="rounded-xl border-[1.5px] border-amber-600 bg-amber-50 px-2.5 py-2.5 text-[11.5px] font-extrabold text-amber-900 hover:bg-amber-100 disabled:opacity-45"
        >
          {state.kidsMode ? 'Help Me!' : 'Tutor'}
        </button>
        <button
          id="btnUndo"
          type="button"
          onClick={onUndo}
          className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-[11.5px] font-bold text-slate-800 hover:bg-slate-100"
        >
          Undo
        </button>
        <button
          id="btnCommit"
          type="button"
          disabled={!state.staged || state.over}
          onClick={onCommit}
          className="flex-1 rounded-xl bg-eco-primary px-3 py-2.5 text-[12.5px] font-extrabold tracking-wide text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {state.kidsMode ? 'GO! NEXT TURN' : 'LOCK IN TURN'}
        </button>
        <button
          id="btnReset"
          type="button"
          onClick={onReset}
          className="rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-[11.5px] font-bold text-slate-800 hover:bg-slate-100"
        >
          New
        </button>
      </div>
    </section>
  );
}
