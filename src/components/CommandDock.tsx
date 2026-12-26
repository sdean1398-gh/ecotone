import {
  PILLAR_NAME,
  RESEARCH_NODES,
  RES_TILE_IDS,
  TILES,
  type GameState,
  type Pillar,
  type TeamId,
  type TileId,
} from '../contracts';
import { getMarketPrice } from '../engine/market';
import { effectiveBuildTurns, getResTileAccess } from '../engine/research';
import { liquidationValue } from '../engine/scoring';
import { curUnit, rName, tShort } from '../utils/labels';
import { PillarGlyph } from './JournalOrnament';
import { TileIcon } from './TileIcon';

export type DockTab = 'hand' | 'shop' | 'lab';

interface CommandDockProps {
  state: GameState;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  onSelectHand: (idx: number) => void;
  onSelectMarketTile: (tid: TileId, cost: number, royaltyTo?: TeamId, royaltyAmount?: number) => void;
  onLiquidate: () => void;
  onTutor: () => void;
  onUndo: () => void;
  onCommit: () => void;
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

export function CommandDock({
  state,
  activeTab,
  onTabChange,
  onSelectHand,
  onSelectMarketTile,
  onLiquidate,
  onTutor,
  onUndo,
  onCommit,
  onToggleAccelerate,
}: CommandDockProps) {
  const lock = state.focusedLockKey ? state.boardA.locks[state.focusedLockKey] : null;
  const availForYou =
    state.creditsA + 1 - (state.research?.stagedA ? RESEARCH_NODES[state.research.stagedA].costPerTurn : 0);
  const marketEntries = Object.entries(state.market) as [TileId, (typeof state.market)[string]][];
  const isBasin = state.tier === 'basin' && Boolean(state.research);
  const currentTab: DockTab = activeTab === 'lab' && !isBasin ? 'hand' : activeTab;

  const canLiq = state.selected?.source === 'HAND' && !state.over;
  const liqVal =
    state.selected?.source === 'HAND' ? liquidationValue(state.handYou[state.selected.idx]) : 0;
  const isStagedLiq = state.staged?.type === 'LIQ';

  const stagedIs3Turn =
    state.tier !== 'site' &&
    state.staged &&
    state.staged.type !== 'LIQ' &&
    effectiveBuildTurns(state.tier, state.staged.tid, state.research, 'A', false) === 3;
  const canAffordAccel =
    stagedIs3Turn &&
    state.creditsA + 1 - (state.staged?.type === 'BUY' ? state.staged.cost : 0) >= 3;

  const handHasMatch = Boolean(lock && state.handYou.some((h) => lock.legal.includes(h.tid)));
  const shopHasMatch = Boolean(
    lock &&
      marketEntries.some(
        ([tid]) => lock.legal.includes(tid) && getMarketPrice(state.market, tid) <= availForYou,
      ),
  );
  const labHasMatch = Boolean(
    isBasin &&
      lock &&
      RES_TILE_IDS.some((tid) => {
        const access = getResTileAccess(state.research, 'A', tid, state.turn, state.boardA.builtRes);
        return (
          access.available &&
          access.totalCost <= availForYou &&
          (TILES[tid].universalBridge || lock.legal.includes(tid))
        );
      }),
  );

  const unit = curUnit(state.kidsMode);
  const microHint =
    currentTab === 'shop'
      ? `+1 ${unit}/t`
      : currentTab === 'lab'
        ? 'Max 1 each'
        : state.focusedLockKey
          ? 'Tap match'
          : 'Tap a tile';

  return (
    <section
      id="zoneHandWrap"
      className="dock-safe-bottom shrink-0 border-t border-[#C9BFA9] bg-eco-bg px-2 pt-1.5"
    >
      {/* Row 1: Segmented tab switcher + contextual action pill */}
      <div id="dockTabs" className="mb-1.5 flex min-h-[28px] items-center justify-between gap-1.5">
        <div className="flex items-center gap-0.5 rounded-full border border-[#CFC5AF] bg-[#E6DEC9] p-0.5">
          <button
            id="btnTabHand"
            type="button"
            onClick={() => onTabChange('hand')}
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold transition ${
              currentTab === 'hand'
                ? 'bg-eco-surface text-eco-primary shadow-sm'
                : 'text-eco-muted hover:text-eco-ink'
            }`}
          >
            <span>{`Hand (${state.handYou.length})`}</span>
            {handHasMatch && <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />}
          </button>
          <button
            id="btnTabShop"
            type="button"
            onClick={() => onTabChange('shop')}
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold transition ${
              currentTab === 'shop'
                ? 'bg-eco-surface text-eco-primary shadow-sm'
                : 'text-eco-muted hover:text-eco-ink'
            }`}
          >
            <span>{`Shop (${marketEntries.length})`}</span>
            {shopHasMatch && <span className="text-[10px] leading-none text-[#D97706]">★</span>}
          </button>
          {isBasin && (
            <button
              id="btnTabLab"
              type="button"
              onClick={() => onTabChange('lab')}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold transition ${
                currentTab === 'lab'
                  ? 'bg-eco-surface text-eco-hydro shadow-sm'
                  : 'text-eco-muted hover:text-eco-ink'
              }`}
            >
              <span>{`Lab (${RES_TILE_IDS.length})`}</span>
              {labHasMatch && <span className="text-[10px] leading-none text-[#D97706]">★</span>}
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end">
          {canLiq || isStagedLiq ? (
            <button
              id="btnLiq"
              type="button"
              disabled={!canLiq && !isStagedLiq}
              onClick={onLiquidate}
              className={`token-btn whitespace-nowrap rounded-full border-[1.5px] px-2.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                isStagedLiq
                  ? 'border-solid border-[#B45309] bg-[#C88A24] text-[#FDFBF6]'
                  : 'border-dashed border-[#C88A24] bg-eco-techSoft text-[#7A500D] hover:bg-[#F3E2BA]'
              }`}
            >
              {isStagedLiq
                ? state.kidsMode
                  ? 'TRADING ✓'
                  : 'SELLING ✓'
                : `${state.kidsMode ? 'TRADE' : 'SELL'} +${liqVal} ${unit}`}
            </button>
          ) : stagedIs3Turn && state.staged && state.staged.type !== 'LIQ' && onToggleAccelerate ? (
            <button
              id="btnAccelerate"
              type="button"
              disabled={!canAffordAccel && !state.staged.accelerate}
              onClick={onToggleAccelerate}
              className={`token-btn whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                state.staged.accelerate
                  ? 'border-eco-hydro bg-eco-hydro text-[#FDFBF6]'
                  : 'border-[#8FC0CB] bg-eco-hydroSoft text-[#145360] hover:bg-[#D2E8EE] disabled:opacity-45'
              }`}
            >
              {state.staged.accelerate ? '⚡ 3t→2t ON' : '⚡ 3t→2t (−3)'}
            </button>
          ) : (
            <span className="whitespace-nowrap text-[10px] font-bold text-eco-muted">
              {microHint}
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Fixed-height card rail (84px across all tabs — zero board jitter) */}
      {currentTab === 'hand' && (
        <div id="handRow" className="grid h-[84px] grid-cols-4 gap-1.5">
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
                className={`hand-card-token flex h-full flex-col items-center justify-between rounded-xl border-2 px-1 py-1 transition ${CARD_STYLE[td.pillar]} ${
                  isSel ? '-translate-y-0.5 border-eco-primary shadow-md' : ''
                } ${isStaged ? 'border-dashed opacity-50' : ''} ${
                  isMatch ? 'ring-2 ring-[#E5A93C]' : ''
                } ${dimmed ? 'opacity-35' : ''}`}
              >
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-wide ${BADGE_STYLE[td.pillar]}`}
                >
                  {PILLAR_NAME[td.pillar]}
                </span>
                <TileIcon tid={ht.tid} size={28} />
                <div className="w-full truncate text-center text-[9.5px] font-extrabold leading-tight text-eco-ink">
                  {tShort(ht.tid, state.kidsMode)}
                </div>
                <div className="text-[8.5px] font-bold leading-none text-eco-muted tabular-nums">
                  {`+${td.vp} · ${bt}t`}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {currentTab === 'shop' && (
        <div
          id="marketGrid"
          className={
            marketEntries.length <= 4
              ? 'grid h-[84px] grid-cols-4 gap-1.5'
              : 'grid h-[84px] grid-cols-3 grid-rows-2 gap-1'
          }
        >
          {marketEntries.map(([tid, st]) => {
            const pr = getMarketPrice(state.market, tid);
            const cantAfford = pr > availForYou || state.over;
            const isSel = state.selected?.source === 'MKT' && state.selected.tid === tid;
            const isMatch = Boolean(lock && lock.legal.includes(tid));
            const pillarBar =
              TILES[tid].pillar === 'H'
                ? 'border-t-[#1F7A8C]'
                : TILES[tid].pillar === 'B'
                  ? 'border-t-[#3A7D44]'
                  : 'border-t-[#C88A24]';

            if (marketEntries.length <= 4) {
              return (
                <button
                  key={tid}
                  type="button"
                  data-mkt={tid}
                  disabled={cantAfford}
                  onClick={() => onSelectMarketTile(tid, pr)}
                  className={`token-btn flex h-full flex-col items-center justify-between rounded-xl border-[1.5px] border-t-[3px] px-1 py-1 text-[10px] ${pillarBar} ${
                    isSel
                      ? 'border-eco-primary bg-eco-meadow shadow-[0_0_0_2px_rgba(46,158,91,0.28)]'
                      : isMatch
                        ? 'border-[#D97706] bg-eco-techSoft'
                        : 'border-eco-border bg-eco-surface hover:border-eco-primary'
                  } ${cantAfford ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
                >
                  <TileIcon tid={tid} size={26} />
                  <span className="w-full truncate text-center text-[9.5px] font-extrabold leading-tight text-eco-ink">
                    {tShort(tid, state.kidsMode)}
                  </span>
                  <span className="text-[9.5px] font-extrabold leading-none text-eco-hydro tabular-nums">
                    {`${pr} ${unit}`}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tid}
                type="button"
                data-mkt={tid}
                disabled={cantAfford}
                onClick={() => onSelectMarketTile(tid, pr)}
                className={`token-btn flex h-full flex-col items-center justify-center rounded-lg border-[1.5px] border-t-[3px] px-1 py-0.5 text-[10px] ${pillarBar} ${
                  isSel
                    ? 'border-eco-primary bg-eco-meadow shadow-[0_0_0_2px_rgba(46,158,91,0.28)]'
                    : isMatch
                      ? 'border-[#D97706] bg-eco-techSoft'
                      : 'border-eco-border bg-eco-surface hover:border-eco-primary'
                } ${cantAfford ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
              >
                <span className="w-full truncate text-center text-[9.5px] font-extrabold leading-tight text-eco-ink">
                  {tShort(tid, state.kidsMode)}
                </span>
                <span className="mt-0.5 flex items-center gap-0.5 text-[9.5px] font-extrabold leading-none text-eco-ink tabular-nums">
                  {`${pr} ${unit}`}
                  {st.curve === 'NAT' && st.s > 0 && (
                    <span className="text-[#B45309]">{st.s >= 3 ? '▲▲' : '▲'}</span>
                  )}
                  {st.curve === 'TEC' && pr < st.base && (
                    <span className="text-eco-hydro">▼</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {currentTab === 'lab' && isBasin && (
        <div id="labGrid" className="grid h-[84px] grid-cols-3 grid-rows-2 gap-1">
          {RES_TILE_IDS.map((tid) => {
            const access = getResTileAccess(
              state.research,
              'A',
              tid,
              state.turn,
              state.boardA.builtRes,
            );
            const disabled = !access.available || access.totalCost > availForYou || state.over;
            const isSel = state.selected?.source === 'MKT' && state.selected.tid === tid;
            const isMatch = Boolean(
              lock && (TILES[tid].universalBridge || lock.legal.includes(tid)) && access.available,
            );
            const reqNode = TILES[tid].researchNode;

            return (
              <button
                key={tid}
                type="button"
                data-mkt={tid}
                disabled={disabled}
                title={
                  access.reason === 'LOCKED' && reqNode
                    ? state.kidsMode
                      ? `Learn "${rName(reqNode, true)}" in Science Lab first`
                      : `Research ${reqNode} first`
                    : undefined
                }
                onClick={() =>
                  onSelectMarketTile(
                    tid,
                    access.totalCost,
                    access.royaltyTo ?? undefined,
                    access.royaltyAmount > 0 ? access.royaltyAmount : undefined,
                  )
                }
                className={`token-btn flex h-full flex-col items-center justify-center rounded-lg border px-1 py-0.5 text-[9.5px] ${
                  isSel
                    ? 'border-eco-hydro bg-eco-hydroSoft shadow-[0_0_0_2px_rgba(31,122,140,0.28)]'
                    : isMatch
                      ? 'border-[#D97706] bg-eco-techSoft'
                      : 'border-[#B6D2D8] bg-[#F2F7F8]'
                } ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-eco-hydro'}`}
              >
                <span className="w-full truncate text-center font-bold leading-tight text-eco-ink">
                  {tShort(tid, state.kidsMode)}
                </span>
                <span className="mt-0.5 font-extrabold leading-none text-eco-hydro tabular-nums">
                  {access.reason === 'LANDMARK_CAP'
                    ? 'BUILT 1/1'
                    : access.reason === 'EXCLUSIVE'
                      ? state.kidsMode
                        ? `Wait ${access.exclusiveTurnsLeft}t`
                        : `Excl ${access.exclusiveTurnsLeft}t`
                      : access.reason === 'LOCKED'
                        ? state.kidsMode
                          ? 'Lab Lock'
                          : reqNode
                        : `${access.totalCost} ${unit}${!state.kidsMode && access.royaltyAmount > 0 ? ' +R' : ''}`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Row 3: Primary Thumb-Zone Action Row */}
      <div id="dockActions" className="mt-1.5 flex items-center gap-1.5">
        <button
          id="btnTutor"
          type="button"
          disabled={state.over || state.scout}
          onClick={onTutor}
          className="token-btn inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border-[1.5px] border-[#D97706] bg-eco-techSoft px-2.5 py-2.5 text-[11.5px] font-extrabold text-[#7A500D] hover:bg-[#F3E2BA] disabled:opacity-45"
        >
          <PillarGlyph kind="bulb" size={14} />
          <span>{state.kidsMode ? 'Help Me!' : 'Tutor'}</span>
        </button>
        <button
          id="btnCommit"
          type="button"
          disabled={!state.staged || state.over}
          onClick={onCommit}
          className="token-cta flex-1 whitespace-nowrap rounded-xl px-3 py-2.5 text-[12.5px] font-extrabold tracking-wide text-[#FDFBF6] disabled:cursor-not-allowed"
        >
          {state.kidsMode ? 'GO! NEXT TURN' : 'LOCK IN TURN'}
        </button>
        <button
          id="btnUndo"
          type="button"
          onClick={onUndo}
          className="token-btn inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#CFC5B0] bg-eco-surface px-2.5 py-2.5 text-[11.5px] font-bold text-eco-ink hover:bg-eco-soil/40"
        >
          <PillarGlyph kind="undo" size={13} />
          <span>Undo</span>
        </button>
      </div>
    </section>
  );
}
