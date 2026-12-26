import { useEffect, useState } from 'react';

interface TourStep {
  id: string;
  pos: 'above' | 'below';
  title: string;
  body: string;
}

function getTourSteps(kidsMode: boolean): TourStep[] {
  if (kidsMode) {
    return [
      {
        id: 'zoneTopBar',
        pos: 'below',
        title: '1. Top Bar & Menu',
        body: 'Tap the menu button (top-left) to switch maps, toggle Kids Mode, change difficulty, or read the Guide. See your Turn, Points vs. the Other Team, and shared Coins.',
      },
      {
        id: 'zonePillarRow',
        pos: 'below',
        title: '2. The 3 Bars (Water, Nature, Tech)',
        body: 'Grow Water, Nature, and Tech evenly! Your Even Bonus multiplies your shortest bar by 1.5×—so helping your smallest bar gives huge extra points!',
      },
      {
        id: 'boardWrap',
        pos: 'below',
        title: '3. The Map, Bonus Spots & Color Groups',
        body: 'Fill dark Bonus Spots (+4 to +6 pts) and heal orange Dry Dirt. Any 2+ touching tiles of the same color form a Group: 2=+1, 3=+3, 4=+6, 5=+10, 6+=+15 max!',
      },
      {
        id: 'btnPivot',
        pos: 'above',
        title: '4. Your Robot Buddy',
        body: 'This corner chip shows where your Robot Buddy plans to play next turn. Tap it anytime to switch its move! Use Scout (bottom-right) to peek at the Other Team.',
      },
      {
        id: 'dockTabs',
        pos: 'above',
        title: '5. Switch Between Hand & Shop',
        body: 'Flip cleanly between your 4 Hand tiles and the Tile Shop right inside the dock—without covering the map! A gold star shows when the Shop fits a Bonus Spot.',
      },
      {
        id: 'dockActions',
        pos: 'above',
        title: '6. Help Me!, Undo & Go!',
        body: 'Stuck? Tap Help Me! for a floating gold tip that never pushes your buttons off screen. Tap GO! NEXT TURN when your move is ready!',
      },
    ];
  }
  return [
    {
      id: 'zoneTopBar',
      pos: 'below',
      title: '1. Unified Cockpit Bar & Menu',
      body: 'Open the top-left Menu to switch modes (Site, Water, Daily, Basin), toggle Kids Mode, adjust Rival AI, or open the Field Guide. Tap either score pill to diagnose You vs. Rival.',
    },
    {
      id: 'zonePillarRow',
      pos: 'below',
      title: '2. The 3-Pillar Balance Bars',
      body: 'Tracks Water, Nature, and Tech totals. Your Balance Bonus equals 1.5× your lowest bar—keeping all three even beats spamming one tile type.',
    },
    {
      id: 'boardWrap',
      pos: 'below',
      title: '3. Full-Bleed Hex Board & Locks',
      body: 'Plug dark Lock hexes between opposite anchors for +4 to +6 bonus. Same-color clusters (2+) score +1/+3/+6/+10/+15 max; isolated tiles score only half.',
    },
    {
      id: 'btnPivot',
      pos: 'above',
      title: '4. Floating Teammate Bot Chip',
      body: 'Shows your Teammate Bot’s live ghost move. Tap to pivot the bot! On the bottom-right corner, tap Scout to inspect the Rival board (plus zoom controls in Basin).',
    },
    {
      id: 'dockTabs',
      pos: 'above',
      title: '5. Segmented Hand / Shop Dock',
      body: 'Switch between your 4 Hand tiles, the Shared Shop (and Lab landmarks in Basin) in the same compact slot—zero board jitter. Select a Hand tile to reveal SELL (+2/+4 Cr).',
    },
    {
      id: 'dockActions',
      pos: 'above',
      title: '6. Tutor, Lock In & Undo',
      body: 'Tap Tutor for a floating tip overlay with zero layout jump, Undo to clear your staged move, or LOCK IN TURN to advance.',
    },
  ];
}

interface SpotlightTourProps {
  active: boolean;
  stepIdx: number;
  kidsMode: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSkip: () => void;
}

export function SpotlightTour({
  active,
  stepIdx,
  kidsMode,
  onPrev,
  onNext,
  onSkip,
}: SpotlightTourProps) {
  const [popPos, setPopPos] = useState<{ top?: number; bottom?: number }>({ top: 100 });
  const steps = getTourSteps(kidsMode);
  const step = steps[Math.min(stepIdx, steps.length - 1)];

  useEffect(() => {
    document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    if (!active) return;

    const target = document.getElementById(step.id);
    if (target) {
      target.classList.add('tour-spotlight');
    }

    const computePos = () => {
      const rect = target ? target.getBoundingClientRect() : { top: 200, bottom: 300 };
      const vh = window.innerHeight;
      const needed = 175;
      if (step.id === 'boardWrap') {
        setPopPos({ bottom: 16 });
      } else if (step.pos === 'below' && rect.bottom + needed < vh) {
        setPopPos({ top: Math.max(12, rect.bottom + 10) });
      } else if (step.pos === 'above' && rect.top - needed > 0) {
        setPopPos({ bottom: Math.max(12, vh - rect.top + 10) });
      } else if (rect.top > vh / 2) {
        setPopPos({ top: 12 });
      } else {
        setPopPos({ bottom: 12 });
      }
    };

    computePos();
    window.addEventListener('resize', computePos);
    return () => {
      window.removeEventListener('resize', computePos);
      document.querySelectorAll('.tour-spotlight').forEach((el) => el.classList.remove('tour-spotlight'));
    };
  }, [active, step]);

  if (!active) return null;

  return (
    <>
      <div id="tourDim" className="fixed inset-0 z-[70] bg-[#232B24]/60" />
      <div
        id="tourPopover"
        style={{ ...popPos, borderColor: '#E5A93C', borderWidth: '2px' }}
        className="journal-card fixed left-1/2 z-[90] max-h-[45dvh] w-[min(430px,calc(100vw-20px))] -translate-x-1/2 overflow-y-auto rounded-2xl px-4 py-3 text-eco-ink"
      >
        <div className="mb-1.5 flex items-center justify-between">
          <span id="tourStepTag" className="rounded-full bg-eco-primary px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#FDFBF6]">
            {`SCREEN TOUR ${stepIdx + 1} / ${steps.length}`}
          </span>
          <button
            id="btnTourSkip"
            type="button"
            onClick={onSkip}
            className="token-btn rounded-lg border border-eco-border bg-eco-bg px-2 py-0.5 text-[10.5px] font-bold text-eco-ink hover:bg-eco-soil/50"
          >
            Skip Tour
          </button>
        </div>
        <h3 id="tourPopTitle" className="m-0 mb-1 font-serif text-[15px] font-bold text-eco-primary">
          {step.title}
        </h3>
        <p id="tourPopBody" className="m-0 mb-2.5 text-[11.5px] leading-relaxed text-eco-ink">
          {step.body}
        </p>
        <div className="flex items-center justify-between gap-2">
          <button
            id="btnTourPrev"
            type="button"
            onClick={onPrev}
            style={{ visibility: stepIdx === 0 ? 'hidden' : 'visible' }}
            className="token-btn rounded-lg border border-eco-border bg-eco-bg px-3 py-1.5 text-[11.5px] font-bold text-eco-ink hover:bg-eco-soil/50"
          >
            ← Back
          </button>
          <button
            id="btnTourNext"
            type="button"
            onClick={onNext}
            className="token-cta rounded-lg px-3.5 py-1.5 text-[12px] font-extrabold text-[#FDFBF6]"
          >
            {stepIdx === steps.length - 1 ? 'Start Hands-On Practice →' : 'Next →'}
          </button>
        </div>
      </div>
    </>
  );
}
