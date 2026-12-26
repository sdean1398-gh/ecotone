import type { TutorialState } from '../contracts';

interface TutorialBannerProps {
  tutorial: TutorialState;
  kidsMode: boolean;
  onExit: () => void;
  onNext: () => void;
}

export function TutorialBanner({ tutorial, kidsMode, onExit, onNext }: TutorialBannerProps) {
  if (!tutorial.active) return null;

  let title = '';
  let body = '';
  let nextText = '';

  if (tutorial.step === 1) {
    title = kidsMode
      ? 'Lesson 1: Clean Dirty Water (Bonus Spot)'
      : 'Lesson 1: Stop Pollution (Solve a Lock)';
    if (!tutorial.completedStep) {
      body = kidsMode
        ? 'The dark Clean Water spot sits between a Factory and a River. Tap Marsh below to snap it in, then press GO! NEXT TURN!'
        : 'The dark Filter Runoff hex sits between a Factory and a River. Tap Wetland below to snap it in, then press LOCK IN TURN!';
    } else {
      body =
        'Awesome! (+10 VP!) Your Wetland scored +4 Tile and +6 Runoff Lock Bonus, AND stopped the Factory’s −4 penalty!';
      nextText = 'Next Lesson: Heal Soil →';
    }
  } else if (tutorial.step === 2) {
    title = kidsMode
      ? 'Lesson 2: Heal Dry Dirt & Color Groups'
      : 'Lesson 2: Heal Blight & Group Colors';
    if (!tutorial.completedStep) {
      body = kidsMode
        ? 'Cracked orange Dry Dirt costs −2 pts at game end. Tap Wild Grass below, tap ON TOP of Dry Dirt to heal it, then press GO! NEXT TURN!'
        : 'Cracked orange Blight costs −2 pts at game end. Tap Meadow below, tap directly ON TOP of Blight to heal it, then press LOCK IN TURN!';
    } else {
      body =
        'Healed! Remember: 2 or more touching same-color tiles form a Cluster (2=+1, 3=+3, 4=+6, 5=+10, 6+=+15 max)!';
      nextText = 'Next Lesson: 3-Bar Balance →';
    }
  } else {
    title = kidsMode
      ? 'Lesson 3: Grow All 3 Bars & Robot Buddy'
      : 'Lesson 3: Balance All 3 Bars & Teammate Ghost';
    if (!tutorial.completedStep) {
      body = kidsMode
        ? 'Your Tech bar is 0 (Even Bonus +0), and your Robot Buddy (blue dashed hex) is placing a Pond. Tap Checker or Bricks below, place it beside the Factory or River, then press GO! NEXT TURN!'
        : 'Notice your Tech bar is 0 (so Balance Bonus is +0), and your Teammate Bot (blue dashed hex) is placing a Pond. Tap Sensors or Pavers below, place it beside the Factory or River, then press LOCK IN TURN!';
    } else {
      body =
        'You’ve got it! Raising your lowest bar (Tech) unlocked your 1.5× Balance Bonus, and your partner placed a Pond with you!';
      nextText = 'Play Full Site Match →';
    }
  }

  return (
    <section
      id="tutBar"
      className="flex shrink-0 flex-col gap-1 border-b-2 border-l-4 border-b-eco-hydro border-l-eco-hydro bg-eco-hydroSoft px-2.5 py-1.5 text-[11px] text-[#143D47]"
    >
      <div className="flex items-center justify-between font-extrabold">
        <span id="tutTitle">{title}</span>
        <span id="tutStepPill" className="shrink-0 rounded-full bg-eco-hydro px-2 py-0.5 text-[9.5px] text-[#FDFBF6]">
          STEP {tutorial.step}/3
        </span>
      </div>
      <div id="tutBody" className="leading-snug">
        {body}
      </div>
      <div className="flex items-center justify-between">
        <button
          id="btnTutExit"
          type="button"
          onClick={onExit}
          className="token-btn rounded-full border border-[#8FC0CB] bg-eco-surface px-2.5 py-0.5 text-[10px] font-bold text-[#145360] hover:bg-eco-bg"
        >
          Exit Tutorial
        </button>
        {tutorial.completedStep && (
          <button
            id="btnTutNext"
            type="button"
            onClick={onNext}
            className="token-cta rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-[#FDFBF6]"
          >
            {nextText}
          </button>
        )}
      </div>
    </section>
  );
}
