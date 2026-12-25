import { CONTRACTS_V2, type ContractId, type GameState } from '../contracts';
import { canSignContract, evaluateContractProgress } from '../engine/contractsEngine';
import { cDesc, cName, cProgressLabel, curUnit, ptUnit } from '../utils/labels';
import { CornerSprig } from './JournalOrnament';

interface ContractsModalProps {
  open: boolean;
  state: GameState;
  onSignContract: (contractId: ContractId) => void;
  onClose: () => void;
}

export function ContractsModal({ open, state, onSignContract, onClose }: ContractsModalProps) {
  if (!open || !state.contracts) return null;
  const c = state.contracts;
  const kids = state.kidsMode;
  const unit = curUnit(kids);
  const pts = ptUnit(kids);
  const frozen = state.turn <= c.freezeUntilA;
  const activeDef = c.activeA ? CONTRACTS_V2[c.activeA.id] : null;
  const activeProg = c.activeA
    ? evaluateContractProgress(c.activeA, state.boardA, state.research, 'A')
    : null;

  return (
    <div id="contractsModal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-3">
      <div className="journal-card relative max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-3 flex items-center justify-between pb-2">
          <div>
            <h2 className="m-0 font-serif text-[18px] font-bold text-eco-primary">
              {kids ? 'Bonus Missions (Extra Coins!)' : 'Strings-Attached Contracts'}
            </h2>
            <p className="m-0 text-[10.5px] text-eco-muted">
              {kids
                ? 'Pick 1 mission at a time. Get Coins now! Finish in time for bonus Pts, or lose Pts and pause Grants for 2 turns.'
                : `Max 1 active. Upfront ${unit} paid now; miss the deadline for VP penalty + 2t Grant Freeze.`}
            </p>
          </div>
          <button
            id="btnCloseContracts"
            type="button"
            onClick={onClose}
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        {frozen && (
          <div className="mb-2.5 rounded-lg border border-[#D9A77A] bg-eco-hazardSoft px-3 py-2 text-[11.5px] font-bold text-[#8A3B08]">
            {kids
              ? `Grants paused through Turn ${c.freezeUntilA} — wait before taking a new mission.`
              : `Grant Freeze active through Turn ${c.freezeUntilA} — cannot claim grants or sign new contracts yet.`}
          </div>
        )}

        {c.activeA && activeDef && activeProg && (
          <div
            id="activeContractCard"
            className="mb-3 rounded-xl border-2 border-[#DFB968] bg-eco-techSoft p-3 text-[11.5px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[#5C3D0B]">
                {`${kids ? 'ACTIVE MISSION' : 'ACTIVE'}: ${cName(c.activeA.id, kids)}`}
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F1DBA6] px-2 py-0.5 text-[10px] font-extrabold text-[#5C3D0B] tabular-nums">
                {kids
                  ? `${Math.max(0, c.activeA.deadlineTurn - state.turn + 1)}t left · T${c.activeA.deadlineTurn}`
                  : `${Math.max(0, c.activeA.deadlineTurn - state.turn + 1)}t left (by T${c.activeA.deadlineTurn})`}
              </span>
            </div>
            <div className="mt-1 text-eco-ink">{cDesc(c.activeA.id, kids)}</div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] font-bold">
              <span className={activeProg.met ? 'text-eco-primary' : 'text-[#8A3B08]'}>
                {`Progress: ${cProgressLabel(c.activeA.id, activeProg.progressText, kids)}${activeProg.met ? ' ✓ Ready!' : ''}`}
              </span>
              <span className="shrink-0 whitespace-nowrap">
                <span className="text-eco-bio">{`${kids ? 'Win ' : ''}+${activeDef.passVP} ${pts}`}</span>
                {' / '}
                <span className="text-eco-hazard">{`${kids ? 'Miss ' : ''}−${activeDef.failVP} ${pts}`}</span>
              </span>
            </div>
          </div>
        )}

        <h3 className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-eco-muted">
          {kids ? `Available Missions (${c.available.length})` : `Available Contracts (${c.available.length})`}
        </h3>
        <div className="flex flex-col gap-2">
          {c.available.map((cid) => {
            const def = CONTRACTS_V2[cid];
            const check = canSignContract(c, 'A', cid, state.turn);
            return (
              <div key={cid} className="rounded-xl border border-eco-border bg-eco-bg p-2.5 text-[11px]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-eco-ink">
                      {kids ? cName(cid, true) : `${def.id} ${def.name}`}
                    </div>
                    <div className="mt-0.5 text-eco-muted">{cDesc(cid, kids)}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[9.5px] font-bold">
                      <span className="rounded bg-eco-hydroSoft px-1.5 py-0.5 text-[#145360]">
                        {kids ? `+${def.upfrontCr} ${unit} now` : `+${def.upfrontCr} ${unit} upfront`}
                      </span>
                      <span className="rounded bg-[#EAE3D2] px-1.5 py-0.5 text-eco-ink">
                        {kids ? `${def.deadlineTurns} turns` : `${def.deadlineTurns}t deadline`}
                      </span>
                      <span className="rounded bg-eco-bioSoft px-1.5 py-0.5 text-eco-primary">
                        {kids ? `Win +${def.passVP} ${pts}` : `Pass +${def.passVP} ${pts}`}
                      </span>
                      <span className="rounded bg-eco-hazardSoft px-1.5 py-0.5 text-[#8A3B08]">
                        {kids ? `Miss −${def.failVP} ${pts}` : `Fail −${def.failVP} ${pts}`}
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
                        ? 'token-cta text-[#FDFBF6]'
                        : 'cursor-not-allowed border border-[#CFC5AF] bg-[#EAE3D2] text-eco-muted/70'
                    }`}
                  >
                    {check.ok
                      ? `${kids ? 'Take Mission' : 'Sign'} (+${def.upfrontCr} ${unit})`
                      : kids
                        ? "Can't take yet"
                        : 'Unavailable'}
                  </button>
                </div>
              </div>
            );
          })}
          {c.available.length === 0 && (
            <div className="rounded-lg border border-eco-border p-3 text-center text-[11px] text-eco-muted">
              {kids ? 'All missions have been taken.' : 'All contracts have been signed.'}
            </div>
          )}
        </div>

        {c.historyA.length > 0 && (
          <div className="mt-3 border-t border-eco-border pt-2">
            <h3 className="mb-1 text-[10.5px] font-extrabold uppercase tracking-wide text-eco-muted">
              {kids ? 'Past Missions' : 'Contract History'}
            </h3>
            <div className="flex flex-col gap-1">
              {c.historyA.map((h, i) => (
                <div
                  key={`${h.id}-${i}`}
                  className={`flex items-center justify-between rounded-md px-2 py-1 text-[10.5px] font-bold ${
                    h.passed ? 'bg-eco-bioSoft text-eco-primary' : 'bg-eco-hazardSoft text-[#8A3B08]'
                  }`}
                >
                  <span>{`${cName(h.id, kids)} (T${h.turn})`}</span>
                  <span>{`${h.vpDelta >= 0 ? '+' : ''}${h.vpDelta} ${pts}`}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
