export function getCoachTipText(
  turn: number,
  hidden: boolean,
  over: boolean,
  tutorialActive: boolean,
  kidsMode: boolean,
): string | null {
  if (tutorialActive || hidden || over || turn > 3) return null;
  if (turn === 1) {
    return kidsMode
      ? 'Tip 1: Tap the dark Clean Water spot, then pick a glowing tile below!'
      : 'Step 1: Tap a dark Lock hex between Factory & River—valid tiles glow gold.';
  }
  if (turn === 2) {
    return kidsMode
      ? 'Tip 2: Match colors side-by-side & drop Grass onto orange Dry Dirt!'
      : 'Step 2: Touch matching colors for cluster bonus, or drop Meadow on Blight.';
  }
  return kidsMode
    ? 'Tip 3: Keep Water, Nature & Tech even! Stuck? Tap Help Me!'
    : 'Step 3: Keep all 3 bars even (1.5× min). Tap Tutor anytime for help.';
}
