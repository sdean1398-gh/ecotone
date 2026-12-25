import {
  RESEARCH_NODES,
  type GameState,
  type PlayablePillar,
  type ResearchNodeId,
} from '../contracts';
import { canResearchNode } from '../engine/research';
import { curUnit, rEffect, rName, rPrereqList, rReasonLabel, rTrackLabel } from '../utils/labels';
import { CornerSprig } from './JournalOrnament';

interface ResearchModalProps {
  open: boolean;
  state: GameState;
  onStageNode: (nodeId: ResearchNodeId | null) => void;
  onClose: () => void;
}

const TRACKS: { key: PlayablePillar; color: string; nodes: ResearchNodeId[] }[] = [
  { key: 'H', color: 'text-[#145360] border-[#8FC0CB] bg-eco-hydroSoft/70', nodes: ['R-H0', 'R-H1', 'R-H2'] },
  { key: 'B', color: 'text-eco-primary border-[#96C09A] bg-eco-bioSoft/70', nodes: ['R-B0', 'R-B1', 'R-B2'] },
  { key: 'T', color: 'text-[#7A500D] border-[#DFB968] bg-eco-techSoft/75', nodes: ['R-T0', 'R-T1', 'R-T2'] },
];

export function ResearchModal({ open, state, onStageNode, onClose }: ResearchModalProps) {
  if (!open || !state.research) return null;
  const r = state.research;
  const kids = state.kidsMode;
  const unit = curUnit(kids);
  const availCr = state.creditsA + 1;

  return (
    <div id="researchModal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-3">
      <div className="journal-card relative max-h-[88vh] w-full max-w-[450px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-3 flex items-center justify-between pb-2">
          <div>
            <h2 className="m-0 font-serif text-[18px] font-bold text-eco-primary">
              {kids ? 'Team Science Lab (9 Projects)' : 'Parallel Team Lab (9 Nodes)'}
            </h2>
            <p className="m-0 text-[10.5px] text-eco-muted">
              {kids
                ? 'Pick 1 science project each turn AND still place a tile! Each special landmark can be built once.'
                : '1 team lab step/turn without sacrificing tile placement. 3-turn exclusivity + max-1 Landmark cap.'}
            </p>
          </div>
          <button
            id="btnCloseResearch"
            type="button"
            onClick={onClose}
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between rounded-lg border border-[#8FC0CB] bg-eco-hydroSoft px-2.5 py-1.5 text-[11px] font-bold text-[#145360]">
          <span>
            {kids
              ? `Team Coins (with +1 free Coin): ${availCr} ${unit}`
              : `Budget (incl. +1 ${unit} stipend): ${availCr} ${unit}`}
          </span>
          {r.stagedA && (
            <button
              type="button"
              onClick={() => onStageNode(null)}
              className="token-btn rounded border border-[#8FC0CB] bg-eco-surface px-2 py-0.5 text-[10px] font-extrabold text-[#145360] hover:bg-[#D2E8EE]"
            >
              {`Cancel ${kids ? rName(r.stagedA, true) : r.stagedA}`}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {TRACKS.map((track) => (
            <div key={track.key} className={`rounded-xl border p-2 ${track.color}`}>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide">
                {rTrackLabel(track.key, kids)}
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
                    doneB &&
                    !doneA &&
                    fm === 'B' &&
                    (exclUntil === null || state.turn > exclUntil) &&
                    def.royalty > 0;
                  const check = canResearchNode(r, 'A', nodeId, availCr);

                  return (
                    <div
                      key={nodeId}
                      className={`rounded-lg border p-2 text-[11px] ${
                        isQueued
                          ? 'border-eco-hydro bg-eco-surface ring-2 ring-[#8FC0CB]'
                          : doneA
                            ? 'border-[#96C09A] bg-eco-bioSoft/80'
                            : 'border-eco-border bg-eco-surface'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="font-extrabold text-eco-ink">
                              {kids ? rName(nodeId, true) : `${def.id} ${def.name}`}
                            </span>
                            <span className="rounded bg-eco-bg px-1.5 py-0.5 text-[9px] font-bold text-eco-muted">
                              {def.labTurns === 2
                                ? kids
                                  ? `2 turns · ${def.costPerTurn} ${unit}/t`
                                  : `2t · ${def.costPerTurn}/t`
                                : kids
                                  ? `1 turn · ${def.totalCost} ${unit}`
                                  : `1t · ${def.totalCost} ${unit}`}
                            </span>
                            {doneA && (
                              <span className="rounded bg-eco-bio px-1.5 py-0.5 text-[9px] font-extrabold text-[#FDFBF6]">
                                DONE
                              </span>
                            )}
                            {isQueued && (
                              <span className="rounded bg-eco-hydro px-1.5 py-0.5 text-[9px] font-extrabold text-[#FDFBF6]">
                                {kids ? 'PICKED' : 'QUEUED'}
                              </span>
                            )}
                            {!doneA && progA.progress > 0 && (
                              <span className="rounded bg-[#F1DBA6] px-1.5 py-0.5 text-[9px] font-extrabold text-[#6E4609]">
                                {`${kids ? 'STEP' : 'PROGRESS'} ${progA.progress}/${def.labTurns}`}
                              </span>
                            )}
                            {fm === 'A' && (
                              <span className="rounded bg-eco-hydroSoft px-1.5 py-0.5 text-[9px] font-extrabold text-[#145360]">
                                {kids ? 'FIRST TEAM!' : 'FIRST MOVER'}
                              </span>
                            )}
                            {fm === 'TIE' && (
                              <span className="rounded bg-eco-bg px-1.5 py-0.5 text-[9px] font-extrabold text-eco-ink">
                                {kids ? 'TIED (Free)' : 'TIE (0 Royalty)'}
                              </span>
                            )}
                            {rivalExclLeft > 0 && (
                              <span className="rounded bg-eco-hazardSoft px-1.5 py-0.5 text-[9px] font-extrabold text-[#8A3B08]">
                                {kids
                                  ? `Other Team Only: ${rivalExclLeft}t`
                                  : `Rival Excl: ${rivalExclLeft}t left`}
                              </span>
                            )}
                            {openLicensed && (
                              <span className="rounded bg-eco-techSoft px-1.5 py-0.5 text-[9px] font-extrabold text-[#7A500D]">
                                {kids
                                  ? `Open (+${def.royalty} ${unit} fee)`
                                  : `Open (+${def.royalty} ${unit} Royalty)`}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] text-eco-muted">{rEffect(nodeId, kids)}</div>
                          {def.prereqs.length > 0 && (
                            <div className="mt-0.5 text-[9.5px] font-semibold text-eco-muted">
                              {`${kids ? 'Learn first' : 'Requires'}: ${rPrereqList(def.prereqs, kids)}`}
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
                                ? 'token-btn border border-eco-border bg-eco-bg text-eco-ink hover:bg-eco-soil/50'
                                : check.ok
                                  ? 'token-cta text-[#FDFBF6]'
                                  : 'cursor-not-allowed border border-[#CFC5AF] bg-[#EAE3D2] text-eco-muted/70'
                            }`}
                          >
                            {isQueued
                              ? 'Cancel'
                              : check.ok
                                ? `${kids ? 'Learn' : 'Fund'} (−${def.costPerTurn} ${unit})`
                                : rReasonLabel(check.reason, def.prereqs, kids)}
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
