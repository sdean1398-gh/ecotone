import type { GameState } from '../contracts';
import { scoreBoard } from '../engine/scoring';
import { CornerSprig } from './JournalOrnament';

interface ScoreCompareModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export function ScoreCompareModal({ open, state, onClose }: ScoreCompareModalProps) {
  if (!open) return null;

  const cBonA = state.contracts?.bonusVpA ?? 0;
  const cPenA = state.contracts?.penaltyVpA ?? 0;
  const cBonB = state.contracts?.bonusVpB ?? 0;
  const cPenB = state.contracts?.penaltyVpB ?? 0;

  const a = scoreBoard(state.boardA, state.grantVpA, false, cBonA, cPenA);
  const b = scoreBoard(state.boardB, state.grantVpB, false, cBonB, cPenB);
  const estA = scoreBoard(state.boardA, state.grantVpA, true, cBonA, cPenA);
  const estB = scoreBoard(state.boardB, state.grantVpB, true, cBonB, cPenB);

  const lowestBar =
    a.sH <= a.sB && a.sH <= a.sT ? 'Water' : a.sB <= a.sT ? 'Nature' : 'Tech';

  const diffs = [
    {
      name: '3-Bar Balance Bonus',
      gap: b.dBalance - a.dBalance,
      tip: `Raise your lowest bar (${lowestBar}) to earn +1.5× bonus points!`,
    },
    {
      name: 'Matching Clusters',
      gap: b.dCluster - a.dCluster,
      tip: 'Place same-color tiles touching each other (groups of 3–6 give huge Cluster points).',
    },
    {
      name: 'Solved Lock Bonuses',
      gap: b.dLocks - a.dLocks,
      tip: 'Tap dark Lock hexes to plug them for +4 to +6 instant bonus points.',
    },
    {
      name: 'Placed Tile Base VP',
      gap: b.dBase - a.dBase,
      tip: 'Avoid placing isolated tiles (they score half!) and buy higher-VP Scarce tiles.',
    },
    {
      name: 'Public Grants',
      gap: b.grantVP - a.grantVP,
      tip: 'Check the Grant pills under your bars—each Grant is worth +10 to +16 VP!',
    },
  ].sort((x, y) => y.gap - x.gap);

  const isDaily = state.mode === 'daily';

  return (
    <div id="scoreCompareModal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-4">
      <div className="journal-card relative max-h-[86vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-2.5 flex items-center justify-between pb-2">
          <h2 className="m-0 font-serif text-[17px] font-bold text-eco-primary">
            {isDaily ? 'Live Score Breakdown — Daily Solo' : 'Live Score Comparison — You vs. Rival'}
          </h2>
          <button
            id="btnCloseModal"
            type="button"
            onClick={onClose}
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        {!isDaily && b.total > a.total && (
          <div className="mb-2.5 rounded-lg border-[1.5px] border-[#D9A77A] bg-eco-hazardSoft px-3 py-2 text-[12px] text-[#8A3B08]">
            <strong>{`Why Rival is ahead (+${b.total - a.total} VP): `}</strong>
            {`They lead in ${diffs[0].name} (+${Math.max(1, diffs[0].gap)} VP).`}
            <br />
            <strong>Best way to catch up: </strong>
            {diffs[0].tip}
          </div>
        )}
        {!isDaily && a.total > b.total && (
          <div className="mb-2.5 rounded-lg border-[1.5px] border-[#96C09A] bg-eco-bioSoft px-3 py-2 text-[12px] text-eco-primary">
            <strong>{`You’re winning by +${a.total - b.total} VP! `}</strong>
            Keep your 3 bars even and watch pending penalties below.
          </div>
        )}
        {!isDaily && a.total === b.total && (
          <div className="mb-2.5 rounded-lg border-[1.5px] border-[#8FC0CB] bg-eco-hydroSoft px-3 py-2 text-[12px] text-[#145360]">
            <strong>{`Dead even (${a.total} vs ${b.total} VP)! `}</strong>
            Tap the Tutor button to find the highest-point move this turn.
          </div>
        )}

        <table className="my-2 w-full border-collapse text-[12px] text-eco-ink">
          <thead>
            <tr className="bg-eco-primary text-[#FDFBF6]">
              <th className="px-2 py-1.5 text-left">Score Source</th>
              <th className="px-2 py-1.5 text-right">You</th>
              {!isDaily && <th className="px-2 py-1.5 text-right">Rival</th>}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">
                <strong>Placed Tiles</strong>
                <div className="text-[10px] text-eco-muted">
                  {isDaily
                    ? `W/N/T: ${a.sH}/${a.sB}/${a.sT}`
                    : `W/N/T: ${a.sH}/${a.sB}/${a.sT} vs ${b.sH}/${b.sB}/${b.sT}`}
                </div>
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dBase}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dBase}`}</td>}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">
                <strong>Matching Clusters</strong>
                <div className="text-[10px] text-eco-muted">2=+1, 3=+3, 4=+6, 5=+10, 6+=+15</div>
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dCluster}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dCluster}`}</td>}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">
                <strong>Solved Locks</strong>
                <div className="text-[10px] text-eco-muted">Dark Lock hex bonuses</div>
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dLocks}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dLocks}`}</td>}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">
                <strong>3-Bar Balance (1.5× min)</strong>
                <div className="text-[10px] text-eco-muted">
                  {`Lowest bar: ${Math.min(a.sH, a.sB, a.sT)}`}
                  {!isDaily ? ` vs ${Math.min(b.sH, b.sB, b.sT)}` : ''}
                </div>
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dBalance}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dBalance}`}</td>}
            </tr>
            {state.tier !== 'site' && (
              <tr className="border-b border-eco-border">
                <td className="px-2 py-1.5">
                  <strong>Public Grants</strong>
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.grantVP}`}</td>
                {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.grantVP}`}</td>}
              </tr>
            )}
            {state.tier === 'basin' && (
              <tr className="border-b border-eco-border">
                <td className="px-2 py-1.5">
                  <strong>Contracts (Net)</strong>
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${a.contractBonusVP - a.contractPenaltyVP >= 0 ? '+' : ''}${a.contractBonusVP - a.contractPenaltyVP}`}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${b.contractBonusVP - b.contractPenaltyVP >= 0 ? '+' : ''}${b.contractBonusVP - b.contractPenaltyVP}`}
                </td>
              </tr>
            )}
            <tr className="border-b border-eco-border bg-eco-bg font-extrabold">
              <td className="px-2 py-1.5">LIVE SCORE</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{a.total}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{b.total}</td>}
            </tr>
            <tr className="bg-eco-hazardSoft">
              <td className="px-2 py-1.5">
                <strong>Pending End-Game Penalties</strong>
                <div className="text-[10px] text-[#8A3B08]">Unbuffered Factories, Blight, Unfilled Locks</div>
              </td>
              <td className="px-2 py-1.5 text-right font-bold text-eco-hazard tabular-nums">{`−${estA.pHazard}`}</td>
              {!isDaily && (
                <td className="px-2 py-1.5 text-right font-bold text-eco-hazard tabular-nums">{`−${estB.pHazard}`}</td>
              )}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
