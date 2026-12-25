import { DIFF_LABELS, type BotMove, type GameMode, type RivalDifficulty } from '../contracts';
import { curUnit, tShort } from '../utils/labels';

interface PartnerStripProps {
  mode: GameMode;
  ghost: BotMove | null;
  kidsMode: boolean;
  rivalDiff: RivalDifficulty;
  automaLog: string | null;
  onCycleDiff: () => void;
  onPivotBot: () => void;
}

export function PartnerStrip({
  mode,
  ghost,
  kidsMode,
  rivalDiff,
  automaLog,
  onCycleDiff,
  onPivotBot,
}: PartnerStripProps) {
  const botLabel = kidsMode ? 'Robot Buddy' : 'Teammate Bot';
  const partnerText = ghost
    ? ghost.type === 'BUY'
      ? `${botLabel} will buy ${tShort(ghost.tid, kidsMode)} (${ghost.cost} ${curUnit(kidsMode)})`
      : `${botLabel} will place ${tShort(ghost.tid, kidsMode)}`
    : `${botLabel}: Waiting`;

  return (
    <div
      id="zonePartnerStrip"
      className="flex items-center justify-between gap-2 border-y border-[#BBD0EC] bg-[#EEF4FB] px-2.5 py-1 text-[11px]"
    >
      <div className="flex min-w-0 items-center gap-1.5 font-semibold text-[#1E4B78]">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563EB]" />
        <span id="partnerText" className="truncate">
          {mode === 'daily' && automaLog ? `${partnerText} · ${automaLog}` : partnerText}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {mode !== 'daily' && (
          <button
            id="btnHudDiff"
            type="button"
            onClick={onCycleDiff}
            title="Change Rival AI Difficulty"
            className="rounded-full border border-[#D9A77A] bg-eco-hazardSoft px-2 py-0.5 text-[10px] font-extrabold text-[#8A3B08] hover:bg-[#EED9B7]"
          >
            {`Rival: ${DIFF_LABELS[rivalDiff]}`}
          </button>
        )}
        <button
          id="btnPivot"
          type="button"
          onClick={onPivotBot}
          className="rounded-full border border-[#2563EB] bg-eco-surface px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8] hover:bg-[#DBEAFE]"
        >
          {kidsMode ? '↻ Switch Buddy' : '↻ Pivot Bot'}
        </button>
      </div>
    </div>
  );
}
