import {
  RESEARCH_NODES,
  type GameState,
  type ResearchNodeId,
} from '../contracts';
import { canResearchNode } from '../engine/research';
import { curUnit } from '../utils/labels';

interface ResearchModalProps {
  open: boolean;
  state: GameState;
  onStageNode: (nodeId: ResearchNodeId | null) => void;
  onClose: () => void;
}

const TRACKS: { key: 'H' | 'B' | 'T'; label: string; color: string; nodes: ResearchNodeId[] }[] = [
  { key: 'H', label: 'Hydrology', color: 'text-sky-800 border-sky-200 bg-sky-50/70', nodes: ['R-H0', 'R-H1', 'R-H2'] },
  { key: 'B', label: 'Biota', color: 'text-green-900 border-green-200 bg-green-50/70', nodes: ['R-B0', 'R-B1', 'R-B2'] },
  { key: 'T', label: 'Green Tech', color: 'text-slate-800 border-slate-300 bg-slate-100/80', nodes: ['R-T0', 'R-T1', 'R-T2'] },
];

export function ResearchModal({ open, state, onStageNode, onClose }: ResearchModalProps) {
  if (!open || !state.research) return null;
  const r = state.research;
  const unit = curUnit(state.kidsMode);
  const availCr = state.creditsA + 1;

  return (
    <div id="researchModal" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3">
      <div className="max-h-[88vh] w-full max-w-[450px] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between border-b-2 border-indigo-700 pb-2">
          <div>
            <h2 className="m-0 text-[16px] font-extrabold text-indigo-900">
              Parallel Team Lab (9 Nodes)
            </h2>
            <p className="m-0 text-[10.5px] text-slate-600">
              1 team lab step/turn without sacrificing tile placement. 3-turn exclusivity + max-1 Landmark cap.
            </p>
          </div>
          <button
            id="btnCloseResearch"
            type="button"
            onClick={onClose}
            className="h-7 w-7 shrink-0 rounded-full bg-slate-100 font-extrabold text-slate-800 hover:bg-slate-200"
          >
            ×
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-950">
          <span>{`Budget (incl. +1 ${unit} stipend): ${availCr} ${unit}`}</span>
          {r.stagedA && (
            <button
              type="button"
              onClick={() => onStageNode(null)}
              className="rounded bg-indigo-200 px-2 py-0.5 text-[10px] font-extrabold text-indigo-950 hover:bg-indigo-300"
            >
              {`Cancel ${r.stagedA}`}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {TRACKS.map((track) => (
            <div key={track.key} className={`rounded-xl border p-2 ${track.color}`}>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide">
                {track.label}
              </div>
              <div className="flex flex-col gap-1.5">
                {track.nodes.map((nodeId) => {
                  const def = RESEARCH_NODES[nodeId];
                  const progA = r.nodesA[nodeId];
                  const doneA = progA.completedTurn !== null;
                  const doneB = r.nodesB[nodeId].completedTurn !== null;
                  const isQueued = r.stagedA === nodeId;
                  const fm = r.firstMover[nodeId];
                  const exclUntil = r.exclusivityUntil[nodeId];
                  const rivalExclLeft =
                    doneB && !doneA && fm === 'B' && exclUntil !== null && state.turn <= exclUntil
                      ? exclUntil - state.turn + 1
                      : 0;
                  const openLicensed =
                    doneB && !doneA && fm === 'B' && (exclUntil === null || state.turn > exclUntil);
                  const check = canResearchNode(r, 'A', nodeId, availCr);

                  return (
                    <div
                      key={nodeId}
                      className={`rounded-lg border bg-white p-2 text-[11px] ${
                        isQueued
                          ? 'border-indigo-600 ring-2 ring-indigo-300'
                          : doneA
                            ? 'border-green-400 bg-green-50/50'
                            : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="font-extrabold text-slate-900">{`${def.id} ${def.name}`}</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                              {def.labTurns === 2 ? `2t · ${def.costPerTurn}/t` : `1t · ${def.totalCost} ${unit}`}
                            </span>
                            {doneA && (
                              <span className="rounded bg-green-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                DONE
                              </span>
                            )}
                            {isQueued && (
                              <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                QUEUED
                              </span>
                            )}
                            {!doneA && progA.progress > 0 && (
                              <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-950">
                                {`PROGRESS ${progA.progress}/${def.labTurns}`}
                              </span>
                            )}
                            {fm === 'A' && (
                              <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-extrabold text-sky-900">
                                FIRST MOVER
                              </span>
                            )}
                            {fm === 'TIE' && (
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-800">
                                TIE (0 Royalty)
                              </span>
                            )}
                            {rivalExclLeft > 0 && (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-extrabold text-red-900">
                                {`Rival Excl: ${rivalExclLeft}t left`}
                              </span>
                            )}
                            {openLicensed && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-900">
                                {`Open (+${def.royalty} ${unit} Royalty)`}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-600">{def.effect}</div>
                          {def.prereqs.length > 0 && (
                            <div className="mt-0.5 text-[9.5px] font-semibold text-slate-500">
                              {`Requires: ${def.prereqs.join(' + ')}`}
                            </div>
                          )}
                        </div>

                        {!doneA && (
                          <button
                            type="button"
                            data-research-node={nodeId}
                            disabled={!isQueued && (!check.ok || state.over)}
                            onClick={() => onStageNode(isQueued ? null : nodeId)}
                            className={`shrink-0 rounded-lg px-2 py-1.5 text-[10px] font-extrabold transition ${
                              isQueued
                                ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                                : check.ok
                                  ? 'bg-indigo-700 text-white hover:bg-indigo-800'
                                  : 'cursor-not-allowed bg-slate-100 text-slate-400'
                            }`}
                          >
                            {isQueued
                              ? 'Cancel'
                              : check.ok
                                ? `Fund (−${def.costPerTurn} ${unit})`
                                : check.reason ?? 'Locked'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
