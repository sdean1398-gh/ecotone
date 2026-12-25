import { CONTRACTS_V2, type ContractId, type GameState } from '../contracts';
import { canSignContract, evaluateContractProgress } from '../engine/contractsEngine';
import { curUnit } from '../utils/labels';

interface ContractsModalProps {
  open: boolean;
  state: GameState;
  onSignContract: (contractId: ContractId) => void;
  onClose: () => void;
}

export function ContractsModal({ open, state, onSignContract, onClose }: ContractsModalProps) {
  if (!open || !state.contracts) return null;
  const c = state.contracts;
  const unit = curUnit(state.kidsMode);
  const frozen = state.turn <= c.freezeUntilA;
  const activeDef = c.activeA ? CONTRACTS_V2[c.activeA.id] : null;
  const activeProg = c.activeA
    ? evaluateContractProgress(c.activeA, state.boardA, state.research, 'A')
    : null;

  return (
    <div id="contractsModal" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3">
      <div className="max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between border-b-2 border-emerald-700 pb-2">
          <div>
            <h2 className="m-0 text-[16px] font-extrabold text-emerald-900">
              Strings-Attached Contracts
            </h2>
            <p className="m-0 text-[10.5px] text-slate-600">
              Max 1 active. Upfront {unit} paid now; miss the deadline for VP penalty + 2t Grant Freeze.
            </p>
          </div>
          <button
            id="btnCloseContracts"
            type="button"
            onClick={onClose}
            className="h-7 w-7 shrink-0 rounded-full bg-slate-100 font-extrabold text-slate-800 hover:bg-slate-200"
          >
            ×
          </button>
        </div>

        {frozen && (
          <div className="mb-2.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-[11.5px] font-bold text-red-900">
            {`Grant Freeze active through Turn ${c.freezeUntilA} — cannot claim grants or sign new contracts yet.`}
          </div>
        )}

        {c.activeA && activeDef && activeProg && (
          <div
            id="activeContractCard"
            className="mb-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-[11.5px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-amber-950">{`ACTIVE: ${activeDef.name}`}</span>
              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 tabular-nums">
                {`${Math.max(0, c.activeA.deadlineTurn - state.turn + 1)}t left (by T${c.activeA.deadlineTurn})`}
              </span>
            </div>
            <div className="mt-1 text-slate-800">{activeDef.desc}</div>
            <div className="mt-1.5 flex items-center justify-between text-[10.5px] font-bold">
              <span className={activeProg.met ? 'text-green-700' : 'text-amber-800'}>
                {`Progress: ${activeProg.progressText}${activeProg.met ? ' ✓ Ready!' : ''}`}
              </span>
              <span>
                <span className="text-green-700">{`+${activeDef.passVP} VP`}</span>
                {' / '}
                <span className="text-red-700">{`−${activeDef.failVP} VP`}</span>
              </span>
            </div>
          </div>
        )}

        <h3 className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
          {`Available Contracts (${c.available.length})`}
        </h3>
        <div className="flex flex-col gap-2">
          {c.available.map((cid) => {
            const def = CONTRACTS_V2[cid];
            const check = canSignContract(c, 'A', cid, state.turn);
            return (
              <div key={cid} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-slate-900">{`${def.id} ${def.name}`}</div>
                    <div className="mt-0.5 text-slate-700">{def.desc}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                      <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-900">
                        {`+${def.upfrontCr} ${unit} upfront`}
                      </span>
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-800">
                        {`${def.deadlineTurns}t deadline`}
                      </span>
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-800">
                        {`Pass +${def.passVP} VP`}
                      </span>
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-800">
                        {`Fail −${def.failVP} VP`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-contract-sign={cid}
                    disabled={!check.ok || state.over}
                    onClick={() => onSignContract(cid)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold ${
                      check.ok && !state.over
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'cursor-not-allowed bg-slate-200 text-slate-400'
                    }`}
                  >
                    {check.ok ? `Sign (+${def.upfrontCr} ${unit})` : 'Unavailable'}
                  </button>
                </div>
              </div>
            );
          })}
          {c.available.length === 0 && (
            <div className="rounded-lg border border-slate-200 p-3 text-center text-[11px] text-slate-500">
              All contracts have been signed.
            </div>
          )}
        </div>

        {c.historyA.length > 0 && (
          <div className="mt-3 border-t border-slate-200 pt-2">
            <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-wide text-slate-600">
              Contract History
            </h3>
            <div className="flex flex-col gap-1">
              {c.historyA.map((h, i) => (
                <div
                  key={`${h.id}-${i}`}
                  className={`flex items-center justify-between rounded-md px-2 py-1 text-[10.5px] font-bold ${
                    h.passed ? 'bg-green-50 text-green-900' : 'bg-red-50 text-red-900'
                  }`}
                >
                  <span>{`${CONTRACTS_V2[h.id].name} (T${h.turn})`}</span>
                  <span>{`${h.vpDelta >= 0 ? '+' : ''}${h.vpDelta} VP`}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
