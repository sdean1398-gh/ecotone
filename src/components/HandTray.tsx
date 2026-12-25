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
  H: 'border-[#8FC0CB] bg-gradient-to-b from-[#E4F2F5] to-[#FDFBF6]',
  B: 'border-[#96C09A] bg-gradient-to-b from-[#E8F3E8] to-[#FDFBF6]',
  T: 'border-[#DFB968] bg-gradient-to-b from-[#FBF3E0] to-[#FDFBF6]',
  HAZ: 'border-[#D9A77A] bg-[#F3E7D3]',
};

const BADGE_STYLE: Record<Pillar, string> = {
  H: 'bg-[#D2E8EE] text-[#145360]',
  B: 'bg-[#D4E6D3] text-[#264B34]',
  T: 'bg-[#F2E0B6] text-[#7A500D]',
  HAZ: 'bg-[#EAD2B5] text-[#8A3B08]',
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
    <section id="zoneHandWrap" className="flex flex-col gap-1.5 bg-eco-bg px-2.5 pb-2.5 pt-1.5">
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
                isSel ? '-translate-y-1 border-eco-primary shadow-md' : ''
              } ${isStaged ? 'border-dashed opacity-50' : ''} ${
                isMatch ? 'ring-2 ring-[#E5A93C]' : ''
              } ${dimmed ? 'opacity-35' : ''}`}
            >
              <span
                className={`rounded-full px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide ${BADGE_STYLE[td.pillar]}`}
              >
                {PILLAR_NAME[td.pillar]}
              </span>
              <TileIcon tid={ht.tid} size={28} />
              <div className="text-center text-[9.5px] font-extrabold leading-tight text-eco-ink">
                {tShort(ht.tid, state.kidsMode)}
              </div>
              <div className="text-[8.5px] font-bold text-eco-muted tabular-nums">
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
              ? 'border-solid border-[#B45309] bg-[#C88A24] text-[#FDFBF6]'
              : 'border-[#C88A24] bg-eco-techSoft text-[#7A500D] hover:bg-[#F3E2BA]'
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
              ? 'border-eco-hydro bg-eco-hydro text-[#FDFBF6]'
              : 'border-[#8FC0CB] bg-eco-hydroSoft text-[#145360] hover:bg-[#D2E8EE] disabled:opacity-45'
          }`}
        >
          {state.staged.accelerate
            ? state.kidsMode
              ? '⚡ Faster Build (3t → 2t, −3 Coins)'
              : '⚡ Accelerated (3t → 2t, −3 Cr applied on Lock In)'
            : state.kidsMode
              ? '⚡ Build Faster! (3t → 2t for 3 Coins)'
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
          className="rounded-xl border-[1.5px] border-[#D97706] bg-eco-techSoft px-2.5 py-2.5 text-[11.5px] font-extrabold text-[#7A500D] hover:bg-[#F3E2BA] disabled:opacity-45"
        >
          {state.kidsMode ? 'Help Me!' : 'Tutor'}
        </button>
        <button
          id="btnUndo"
          type="button"
          onClick={onUndo}
          className="rounded-xl border border-eco-border bg-eco-surface px-2.5 py-2.5 text-[11.5px] font-bold text-eco-ink hover:bg-eco-soil/40"
        >
          Undo
        </button>
        <button
          id="btnCommit"
          type="button"
          disabled={!state.staged || state.over}
          onClick={onCommit}
          className="flex-1 rounded-xl bg-eco-primary px-3 py-2.5 text-[12.5px] font-extrabold tracking-wide text-[#FDFBF6] transition hover:bg-[#1E3D29] disabled:cursor-not-allowed disabled:bg-[#A6ABA4]"
        >
          {state.kidsMode ? 'GO! NEXT TURN' : 'LOCK IN TURN'}
        </button>
        <button
          id="btnReset"
          type="button"
          onClick={onReset}
          className="rounded-xl border border-eco-border bg-eco-surface px-2.5 py-2.5 text-[11.5px] font-bold text-eco-ink hover:bg-eco-soil/40"
        >
          New
        </button>
      </div>
    </section>
  );
}
