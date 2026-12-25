import { useState } from 'react';
import type { GameState } from '../contracts';
import { getMedalTier, scoreBoard } from '../engine/scoring';

interface EndMatchModalProps {
  open: boolean;
  state: GameState;
  dailyStreak?: number;
  onRematch: () => void;
  onClose: () => void;
  onShareResult?: (summary: { text: string }) => void;
  shareCardText?: string;
}

export function EndMatchModal({
  open,
  state,
  dailyStreak = 0,
  onRematch,
  onClose,
  onShareResult,
  shareCardText,
}: EndMatchModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const a = scoreBoard(
    state.boardA,
    state.grantVpA,
    true,
    state.contracts?.bonusVpA ?? 0,
    state.contracts?.penaltyVpA ?? 0,
  );
  const b = scoreBoard(
    state.boardB,
    state.grantVpB,
    true,
    state.contracts?.bonusVpB ?? 0,
    state.contracts?.penaltyVpB ?? 0,
  );

  const isDaily = state.mode === 'daily';
  const won = isDaily || a.total > b.total || (a.total === b.total && a.dBalance >= b.dBalance);
  const medal = getMedalTier(state.mode, a.total);

  const handleShare = () => {
    if (!onShareResult || !shareCardText) return;
    onShareResult({ text: shareCardText });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div id="endMatchModal" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="max-h-[86vh] w-full max-w-[440px] overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
        <div className="mb-2.5 flex items-center justify-between border-b-2 border-eco-primary pb-2">
          <h2 className="m-0 text-[16px] font-extrabold text-eco-primary">
            Match Complete — Final Score Breakdown
          </h2>
          <button
            id="btnCloseEndModal"
            type="button"
            onClick={onClose}
            className="h-7 w-7 rounded-full bg-slate-100 font-extrabold text-slate-800 hover:bg-slate-200"
          >
            ×
          </button>
        </div>

        <div className="mb-2.5 rounded-xl border-[1.5px] border-green-300 bg-green-50 p-3 text-center">
          <div className={`text-[18px] font-extrabold ${won ? 'text-eco-primary' : 'text-orange-900'}`}>
            {isDaily ? 'DAILY RESTORATION COMPLETE!' : won ? 'VICTORY!' : 'RIVAL TEAM WINS'}
          </div>
          <div className="mt-0.5 text-[12px] font-bold text-eco-hydro">
            {`Solo Medal: ${medal} (${a.total} VP)`}
          </div>
          {isDaily && dailyStreak > 0 && (
            <div className="mt-1 text-[11px] font-extrabold text-amber-700">
              {`Daily Streak: ${dailyStreak} day${dailyStreak === 1 ? '' : 's'} · ${state.dailyDate}`}
            </div>
          )}
        </div>

        <table className="my-2 w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-eco-primary text-white">
              <th className="px-2 py-1.5 text-left">Score Source</th>
              <th className="px-2 py-1.5 text-right">Your Team</th>
              {!isDaily && <th className="px-2 py-1.5 text-right">Rival Team</th>}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-200">
              <td className="px-2 py-1.5">Placed Tiles (W/N/T)</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`${a.dBase} (${a.sH}/${a.sB}/${a.sT})`}</td>
              {!isDaily && (
                <td className="px-2 py-1.5 text-right tabular-nums">{`${b.dBase} (${b.sH}/${b.sB}/${b.sT})`}</td>
              )}
            </tr>
            <tr className="border-b border-slate-200">
              <td className="px-2 py-1.5">Matching Clusters</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dCluster}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dCluster}`}</td>}
            </tr>
            <tr className="border-b border-slate-200">
              <td className="px-2 py-1.5">Solved Locks</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dLocks}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dLocks}`}</td>}
            </tr>
            <tr className="border-b border-slate-200">
              <td className="px-2 py-1.5">3-Bar Balance (1.5×)</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dBalance}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dBalance}`}</td>}
            </tr>
            {state.tier !== 'site' && (
              <tr className="border-b border-slate-200">
                <td className="px-2 py-1.5">Public Grants</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.grantVP}`}</td>
                {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.grantVP}`}</td>}
              </tr>
            )}
            {state.tier === 'basin' && (
              <tr className="border-b border-slate-200">
                <td className="px-2 py-1.5">Contracts (Net)</td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${a.contractBonusVP - a.contractPenaltyVP >= 0 ? '+' : ''}${a.contractBonusVP - a.contractPenaltyVP}`}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${b.contractBonusVP - b.contractPenaltyVP >= 0 ? '+' : ''}${b.contractBonusVP - b.contractPenaltyVP}`}
                </td>
              </tr>
            )}
            <tr className="border-b border-slate-200">
              <td className="px-2 py-1.5">Unfixed Penalties</td>
              <td className="px-2 py-1.5 text-right font-bold text-red-600 tabular-nums">{`−${a.pHazard}`}</td>
              {!isDaily && (
                <td className="px-2 py-1.5 text-right font-bold text-red-600 tabular-nums">{`−${b.pHazard}`}</td>
              )}
            </tr>
            <tr className="bg-green-50 font-extrabold">
              <td className="px-2 py-2">FINAL SCORE</td>
              <td className="px-2 py-2 text-right tabular-nums">{`${a.total} VP`}</td>
              {!isDaily && <td className="px-2 py-2 text-right tabular-nums">{`${b.total} VP`}</td>}
            </tr>
          </tbody>
        </table>

        <div className="mt-3 flex flex-col gap-2">
          {onShareResult && shareCardText && (
            <button
              id="btnShareResult"
              type="button"
              onClick={handleShare}
              className="w-full rounded-xl border-2 border-eco-hydro bg-sky-50 px-4 py-2.5 text-[13px] font-extrabold text-eco-hydro hover:bg-sky-100"
            >
              {copied ? 'Copied ✓' : 'Share Result'}
            </button>
          )}
          <button
            id="btnRematch"
            type="button"
            onClick={onRematch}
            className="w-full rounded-xl bg-eco-primary px-4 py-3 text-[13px] font-extrabold text-white hover:bg-green-800"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
