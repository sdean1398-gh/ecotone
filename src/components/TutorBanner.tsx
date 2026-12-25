import type { TutorTip } from '../contracts';
import { ptUnit } from '../utils/labels';

interface TutorBannerProps {
  tip: TutorTip | null;
  hidden: boolean;
  kidsMode: boolean;
  onApply: () => void;
}

export function TutorBanner({ tip, hidden, kidsMode, onApply }: TutorBannerProps) {
  if (!tip || hidden) return null;

  return (
    <div
      id="tutorCard"
      className="flex items-center justify-between gap-2 border-y border-l-4 border-y-[#DFB968] border-l-[#D97706] bg-eco-techSoft px-3 py-1.5 text-[11px] leading-snug text-[#5C3D0B]"
    >
      <div id="tutorCardText">
        <strong>{`${kidsMode ? 'Helper Tip' : 'Tutor Tip'} (+${tip.gain} ${ptUnit(kidsMode)}): `}</strong>
        {tip.reason}
      </div>
      <button
        id="btnApplyTutor"
        type="button"
        onClick={onApply}
        className="token-btn shrink-0 rounded-lg border border-[#B45309] bg-[#D97706] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FDFBF6] hover:bg-[#B45309]"
      >
        Stage Tip
      </button>
    </div>
  );
}
