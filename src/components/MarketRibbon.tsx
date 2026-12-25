import { useState } from 'react';
import {
  RES_TILE_IDS,
  TILES,
  type GameState,
  type TeamId,
  type TileId,
} from '../contracts';
import { getMarketPrice } from '../engine/market';
import { getResTileAccess } from '../engine/research';
import { curUnit, tShort } from '../utils/labels';

interface MarketRibbonProps {
  state: GameState;
  onSelectMarketTile: (tid: TileId, cost: number, royaltyTo?: TeamId, royaltyAmount?: number) => void;
}

export function MarketRibbon({ state, onSelectMarketTile }: MarketRibbonProps) {
  const [labOpen, setLabOpen] = useState(true);
  const availForYou =
    state.creditsA + 1 - (state.research?.stagedA ? (state.research.stagedA.endsWith('2') ? 7 : state.research.stagedA.endsWith('1') ? 10 : 6) : 0);
  const lock = state.focusedLockKey ? state.boardA.locks[state.focusedLockKey] : null;
  const entries = Object.entries(state.market) as [TileId, (typeof state.market)[string]][];

  return (
    <section id="zoneMarketWrap" className="border-b border-slate-300 bg-white px-2.5 py-1.5">
      <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wide text-slate-600">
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

          return (
            <button
              key={tid}
              type="button"
              data-mkt={tid}
              disabled={cantAfford}
              onClick={() => onSelectMarketTile(tid, pr)}
              className={`flex flex-col items-center rounded-md border-[1.5px] px-1 py-1 text-[10px] transition ${
                isSel
                  ? 'border-green-600 bg-green-100 shadow-[0_0_0_2px_rgba(22,163,74,0.25)]'
                  : isMatch
                    ? 'border-amber-500 bg-amber-100'
                    : 'border-slate-300 bg-slate-50 hover:border-eco-primary'
              } ${cantAfford ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}
            >
              <span className="text-center font-bold leading-tight text-slate-900">
                {tShort(tid, state.kidsMode)}
              </span>
              <span className="mt-0.5 flex items-center gap-0.5 font-extrabold text-slate-800 tabular-nums">
                {`${pr} ${curUnit(state.kidsMode)}`}
                {st.curve === 'NAT' && st.s > 0 && (
                  <span className="text-red-600">{st.s >= 3 ? '▲▲' : '▲'}</span>
                )}
                {st.curve === 'TEC' && pr < st.base && (
                  <span className="text-sky-600">▼</span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Collapsible Lab Drawer for Basin RES-* Innovations */}
      {state.tier === 'basin' && state.research && (
        <div className="mt-1.5 border-t border-indigo-100 pt-1">
          <button
            id="btnToggleLabDrawer"
            type="button"
            onClick={() => setLabOpen((o) => !o)}
            className="flex w-full items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wide text-indigo-800"
          >
            <span>Lab Innovations (Max 1 Landmark each)</span>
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

                return (
                  <button
                    key={tid}
                    type="button"
                    data-mkt={tid}
                    disabled={disabled}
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
                        ? 'border-indigo-700 bg-indigo-100'
                        : isMatch
                          ? 'border-amber-500 bg-amber-100'
                          : 'border-indigo-200 bg-indigo-50/70'
                    } ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer hover:border-indigo-600'}`}
                  >
                    <span className="truncate font-bold text-indigo-950">
                      {tShort(tid, state.kidsMode)}
                    </span>
                    <span className="font-extrabold text-indigo-800 tabular-nums">
                      {access.reason === 'LANDMARK_CAP'
                        ? 'BUILT 1/1'
                        : access.reason === 'EXCLUSIVE'
                          ? `Excl ${access.exclusiveTurnsLeft}t`
                          : access.reason === 'LOCKED'
                            ? TILES[tid].researchNode
                            : `${access.totalCost} ${curUnit(state.kidsMode)}${access.royaltyAmount > 0 ? ' +R' : ''}`}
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
