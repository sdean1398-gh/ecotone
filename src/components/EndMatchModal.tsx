import { useState } from 'react';
import type { GameState } from '../contracts';
import { getMedalTier, scoreBoard } from '../engine/scoring';
import { HAS_MEDAL_ASSETS, medalAssetUrl, type MedalSlug } from '../utils/assetRegistry';
import { BotanicalDivider, CornerSprig } from './JournalOrnament';

interface EndMatchModalProps {
  open: boolean;
  state: GameState;
  dailyStreak?: number;
  onRematch: () => void;
  onClose: () => void;
  onShareResult?: (summary: { text: string }) => void;
  shareCardText?: string;
}

function getMedalSlug(medal: string): MedalSlug | null {
  if (medal === 'GOLD MASTER') return 'gold';
  if (medal === 'SILVER SKILLED') return 'silver';
  if (medal === 'BRONZE PASS') return 'bronze';
  return null;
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
  const [medalFailed, setMedalFailed] = useState(false);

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
  const medalSlug = getMedalSlug(medal);

  const handleShare = () => {
    if (!onShareResult || !shareCardText) return;
    onShareResult({ text: shareCardText });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div id="endMatchModal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-4">
      <div className="journal-card relative max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-3 flex items-center justify-between pb-2">
          <h2 className="m-0 font-serif text-[17px] font-bold text-eco-primary">
            Match Complete — Final Score Breakdown
          </h2>
          <button
            id="btnCloseEndModal"
            type="button"
            onClick={onClose}
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        <div className="mb-2.5 rounded-xl border-[1.5px] border-[#96C09A] bg-eco-bioSoft/90 p-3 text-center">
          {HAS_MEDAL_ASSETS && medalSlug && !medalFailed && (
            <div className="mx-auto mb-2 h-[76px] w-[76px] overflow-hidden rounded-full border-2 border-[#C88A24]/60 bg-eco-bg shadow-md">
              <img
                src={medalAssetUrl(medalSlug)}
                alt={`${medal} medallion`}
                width={76}
                height={76}
                onError={() => setMedalFailed(true)}
                className="h-full w-full scale-[1.38] object-cover"
              />
            </div>
          )}
          <div className={`font-serif text-[20px] font-bold tracking-wide ${won ? 'text-eco-primary' : 'text-[#8A3B08]'}`}>
            {isDaily ? 'DAILY RESTORATION COMPLETE!' : won ? 'VICTORY!' : 'RIVAL TEAM WINS'}
          </div>
          <BotanicalDivider className="mx-auto max-w-[180px]" />
          <div className="mt-0.5 text-[12px] font-bold text-eco-hydro">
            {`Solo Medal: ${medal} (${a.total} VP)`}
          </div>
          {isDaily && dailyStreak > 0 && (
            <div className="mt-1 text-[11px] font-extrabold text-[#9A6814]">
              {`Daily Streak: ${dailyStreak} day${dailyStreak === 1 ? '' : 's'} · ${state.dailyDate}`}
            </div>
          )}
        </div>

        <table className="my-2 w-full border-collapse text-[12px] text-eco-ink">
          <thead>
            <tr className="bg-eco-primary text-[#FDFBF6]">
              <th className="px-2 py-1.5 text-left">Score Source</th>
              <th className="px-2 py-1.5 text-right">Your Team</th>
              {!isDaily && <th className="px-2 py-1.5 text-right">Rival Team</th>}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">Placed Tiles (W/N/T)</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`${a.dBase} (${a.sH}/${a.sB}/${a.sT})`}</td>
              {!isDaily && (
                <td className="px-2 py-1.5 text-right tabular-nums">{`${b.dBase} (${b.sH}/${b.sB}/${b.sT})`}</td>
              )}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">Matching Clusters</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dCluster}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dCluster}`}</td>}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">Solved Locks</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dLocks}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dLocks}`}</td>}
            </tr>
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">3-Bar Balance (1.5×)</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.dBalance}`}</td>
              {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.dBalance}`}</td>}
            </tr>
            {state.tier !== 'site' && (
              <tr className="border-b border-eco-border">
                <td className="px-2 py-1.5">Public Grants</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{`+${a.grantVP}`}</td>
                {!isDaily && <td className="px-2 py-1.5 text-right tabular-nums">{`+${b.grantVP}`}</td>}
              </tr>
            )}
            {state.tier === 'basin' && (
              <tr className="border-b border-eco-border">
                <td className="px-2 py-1.5">Contracts (Net)</td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${a.contractBonusVP - a.contractPenaltyVP >= 0 ? '+' : ''}${a.contractBonusVP - a.contractPenaltyVP}`}
                </td>
                <td className="px-2 py-1.5 text-right tabular-nums">
                  {`${b.contractBonusVP - b.contractPenaltyVP >= 0 ? '+' : ''}${b.contractBonusVP - b.contractPenaltyVP}`}
                </td>
              </tr>
            )}
            <tr className="border-b border-eco-border">
              <td className="px-2 py-1.5">Unfixed Penalties</td>
              <td className="px-2 py-1.5 text-right font-bold text-eco-hazard tabular-nums">{`−${a.pHazard}`}</td>
              {!isDaily && (
                <td className="px-2 py-1.5 text-right font-bold text-eco-hazard tabular-nums">{`−${b.pHazard}`}</td>
              )}
            </tr>
            <tr className="bg-eco-bioSoft font-extrabold text-eco-primary">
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
              className="token-btn w-full rounded-xl border-2 border-eco-hydro bg-eco-hydroSoft px-4 py-2.5 text-[13px] font-extrabold text-[#145360] hover:bg-[#D2E8EE]"
            >
              {copied ? 'Copied ✓' : 'Share Result'}
            </button>
          )}
          <button
            id="btnRematch"
            type="button"
            onClick={onRematch}
            className="token-cta w-full rounded-xl px-4 py-3 text-[13px] font-extrabold text-[#FDFBF6]"
          >
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
