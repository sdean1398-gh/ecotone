interface CoachBannerProps {
  turn: number;
  hidden: boolean;
  over: boolean;
  tutorialActive: boolean;
  kidsMode: boolean;
  onHide: () => void;
}

export function CoachBanner({
  turn,
  hidden,
  over,
  tutorialActive,
  kidsMode,
  onHide,
}: CoachBannerProps) {
  if (tutorialActive || hidden || over || turn > 3) return null;

  let text = '';
  if (turn === 1) {
    text = kidsMode
      ? 'Tip 1 (Clean Dirty Water!): Tap the dark Clean Water spot between the Factory and River, then tap a glowing tile below and hit GO! NEXT TURN!'
      : 'Step 1 (Solve a Lock): Factories pollute nearby rivers! Tap a dark Filter Runoff hex—valid tiles below glow gold. Tap one, then press LOCK IN TURN.';
  } else if (turn === 2) {
    text = kidsMode
      ? 'Tip 2 (Match Colors & Heal Dirt!): Put Blue next to Blue and Green next to Green for extra points! Drop Wild Grass directly on top of orange Dry Dirt!'
      : 'Step 2 (Group Colors & Heal Soil): Tiles score double when touching matching colors. You can also drop a Meadow directly onto orange Blight soil!';
  } else {
    text = kidsMode
      ? 'Tip 3 (Grow All 3 Bars!): Keep Water, Nature, and Tech even so your shortest bar gives bonus points! Stuck? Tap Help Me! below!'
      : 'Step 3 (Keep All 3 Bars Even): Your Balance Bonus rewards your lowest bar (Water, Nature, or Tech). Tap your You: VP badge anytime to compare scores!';
  }

  return (
    <div
      id="coachBar"
      className="flex items-start justify-between gap-2 border-b border-l-4 border-b-[#DFB968] border-l-[#C88A24] bg-eco-techSoft px-3 py-1.5 text-[11px] leading-snug text-[#5C3D0B]"
    >
      <div id="coachText">{text}</div>
      <button
        id="btnHideCoach"
        type="button"
        onClick={onHide}
        className="token-btn shrink-0 rounded-full border border-[#DFB968] bg-eco-surface px-2 py-0.5 text-[10px] font-bold text-[#5C3D0B] hover:bg-eco-bg"
      >
        Hide
      </button>
    </div>
  );
}
