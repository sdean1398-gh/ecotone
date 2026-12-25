import { useState } from 'react';
import {
  RESEARCH_NODES,
  RES_TILE_IDS,
  TILES,
  type GameState,
  type TeamId,
  type TileId,
} from '../contracts';
import { getMarketPrice } from '../engine/market';
import { getResTileAccess } from '../engine/research';
import { curUnit, rName, tShort } from '../utils/labels';

interface MarketRibbonProps {
  state: GameState;
  onSelectMarketTile: (tid: TileId, cost: number, royaltyTo?: TeamId, royaltyAmount?: number) => void;
}

export function MarketRibbon({ state, onSelectMarketTile }: MarketRibbonProps) {
  const [labOpen, setLabOpen] = useState(true);
  const availForYou =
    state.creditsA + 1 - (state.research?.stagedA ? RESEARCH_NODES[state.research.stagedA].costPerTurn : 0);
  const lock = state.focusedLockKey ? state.boardA.locks[state.focusedLockKey] : null;
  const entries = Object.entries(state.market) as [TileId, (typeof state.market)[string]][];

  return (
    <section id="zoneMarketWrap" className="border-b border-eco-border bg-eco-surface px-2.5 py-1.5">
      <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wide text-eco-muted">
        <span id="mktTitle">
          {state.tier === 'site'
            ? 'Tile Shop (Tap to Buy & Place)'
            : 'Shared Shop (Nature ▲ Rises | Tech ▼ Drops)'}
        </span>
        <span id="mktHint" className="text-eco-hydro">
          {`+1 ${curUnit(state.kidsMode)}/t`}
        </span>
      </div>

      <div
        id="marketGrid"
        className={`grid gap-1 ${state.tier === 'site' ? 'grid-cols-4' : 'grid-cols-3'}`}
      >
        {entries.map(([tid, st]) => {
          const pr = getMarketPrice(state.market, tid);
          const cantAfford = pr > availForYou || state.over;
          const isSel =
            state.selected?.source === 'MKT' && state.selected.tid === tid;
          const isMatch = Boolean(lock && lock.legal.includes(tid));
          const pillarBar =
            TILES[tid].pillar === 'H'
              ? 'border-t-[#1F7A8C]'
              : TILES[tid].pillar === 'B'
                ? 'border-t-[#3A7D44]'
                : 'border-t-[#C88A24]';

          return (
            <button
              key={tid}
              type="button"
              data-mkt={tid}
              disabled={cantAfford}
              onClick={() => onSelectMarketTile(tid, pr)}
              className={`token-btn flex flex-col items-center rounded-md border-[1.5px] border-t-[3px] px-1 py-1 text-[10px] ${pillarBar} ${
                isSel
                  ? 'border-eco-primary bg-eco-meadow shadow-[0_0_0_2px_rgba(46,158,91,0.28)]'
                  : isMatch
                    ? 'border-[#D97706] bg-eco-techSoft'
                    : 'border-eco-border bg-eco-bg hover:border-eco-primary'
              } ${cantAfford ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
            >
              <span className="text-center font-bold leading-tight text-eco-ink">
                {tShort(tid, state.kidsMode)}
              </span>
              <span className="mt-0.5 flex items-center gap-0.5 font-extrabold text-eco-ink tabular-nums">
                {`${pr} ${curUnit(state.kidsMode)}`}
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

      {/* Collapsible Lab Drawer for Basin RES-* Innovations */}
      {state.tier === 'basin' && state.research && (
        <div className="mt-1.5 border-t border-eco-border pt-1">
          <button
            id="btnToggleLabDrawer"
            type="button"
            onClick={() => setLabOpen((o) => !o)}
            className="flex w-full items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wide text-eco-hydro"
          >
            <span>{state.kidsMode ? 'Special Inventions (Max 1 each)' : 'Lab Innovations (Max 1 Landmark each)'}</span>
            <span>{labOpen ? 'Hide ▾' : 'Show ▸'}</span>
          </button>
          {labOpen && (
            <div className="mt-1 grid grid-cols-3 gap-1">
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
                    className={`flex flex-col items-center rounded-md border px-1 py-0.5 text-[9.5px] ${
                      isSel
                        ? 'border-eco-hydro bg-eco-hydroSoft'
                        : isMatch
                          ? 'border-[#D97706] bg-eco-techSoft'
                          : 'border-[#B6D2D8] bg-[#F2F7F8]'
                    } ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-eco-hydro'}`}
                  >
                    <span className="truncate font-bold text-eco-ink">
                      {tShort(tid, state.kidsMode)}
                    </span>
                    <span className="font-extrabold text-eco-hydro tabular-nums">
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
                            : `${access.totalCost} ${curUnit(state.kidsMode)}${!state.kidsMode && access.royaltyAmount > 0 ? ' +R' : ''}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
