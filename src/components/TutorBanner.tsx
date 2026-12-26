import type { TutorTip } from '../contracts';
import { ptUnit } from '../utils/labels';

interface TutorBannerProps {
  tip: TutorTip | null;
  hidden: boolean;
  kidsMode: boolean;
  onApply: () => void;
  onDismiss: () => void;
}

export function TutorBanner({ tip, hidden, kidsMode, onApply, onDismiss }: TutorBannerProps) {
  if (!tip || hidden) return null;

  return (
    <div
      id="tutorCard"
      className="journal-card flex items-center justify-between gap-2 rounded-xl border-l-4 border-l-[#D97706] bg-eco-techSoft/95 px-2.5 py-1.5 text-[10.5px] leading-snug text-[#5C3D0B] shadow-md"
    >
      <div id="tutorCardText" className="min-w-0 flex-1">
        <strong>{`${kidsMode ? 'Helper Tip' : 'Tutor Tip'} (+${tip.gain} ${ptUnit(kidsMode)}): `}</strong>
        {tip.reason}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          id="btnApplyTutor"
          type="button"
          onClick={onApply}
          className="token-btn whitespace-nowrap rounded-lg border border-[#B45309] bg-[#D97706] px-2 py-1 text-[10.5px] font-extrabold text-[#FDFBF6] hover:bg-[#B45309]"
        >
          Stage Tip
        </button>
        <button
          id="btnDismissTutor"
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss tip"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#DFB968] bg-eco-surface text-[12px] font-bold text-[#7A500D] hover:bg-eco-bg"
        >
          ×
        </button>
      </div>
    </div>
  );
}
