import { useEffect, useState } from 'react';

interface TourStep {
  id: string;
  extraId?: string;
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
        title: '1. Top Menu Bar',
        body: 'Pick Site (19) for a quick game or Watershed (37) for a bigger map. Peek at the Other Team (Scout), toggle Kids Mode, or replay this Tutorial anytime.',
      },
      {
        id: 'zoneHudRow',
        pos: 'below',
        title: '2. Turn, Points & Coins',
        body: 'See what Turn it is, your team’s Pts vs. the Other Team (tap either score to see who is winning and why!), and how many Coins your team shares.',
      },
      {
        id: 'zonePillarRow',
        pos: 'below',
        title: '3. The 3 Bars (Water, Nature, Tech)',
        body: 'Try to grow Water, Nature, and Tech evenly! Your Even Bonus multiplies your shortest bar by 1.5×—so helping your smallest bar gives huge extra points!',
      },
      {
        id: 'boardWrap',
        pos: 'below',
        title: '4. The Map, Dark Bonus Spots & Color Groups',
        body: 'This is your shared map! Fill dark Bonus Spots (+4 to +6 pts) and heal orange Dry Dirt. Any 2 or more touching tiles of the same color form a Group: 2=+1, 3=+3, 4=+6, 5=+10, 6+=+15 max!',
      },
      {
        id: 'zoneMarketWrap',
        extraId: 'zonePartnerStrip',
        pos: 'above',
        title: '5. Robot Buddy & The Tile Shop',
        body: 'Right above the shop, your Robot Buddy previews where it plans to play (tap Switch Buddy to change it). Tap any tile in the Tile Shop to buy and place it right away!',
      },
      {
        id: 'zoneHandWrap',
        pos: 'above',
        title: '6. Your 4 Tiles, Trade & Help Me!',
        body: 'Pick one of your 4 tiles to place on the map, or TRADE a tile you don’t want for extra Coins. Stuck? Tap Help Me! for a gold tip, then hit GO! NEXT TURN!',
      },
    ];
  }
  return [
    {
      id: 'zoneTopBar',
      pos: 'below',
      title: '1. Top Bar (Modes & Tools)',
      body: 'Switch between quick Site (19 hexes) and full Watershed (37 hexes), toggle Kids Mode, peek at the rival board with Scout, or open the Guide.',
    },
    {
      id: 'zoneHudRow',
      pos: 'below',
      title: '2. Turn, Score & Shared Credits',
      body: 'Tracks the current Turn, your live VP vs. Rival VP (tap either score pill anytime for a side-by-side diagnosis!), and your team’s shared Eco-Credits.',
    },
    {
      id: 'zonePillarRow',
      pos: 'below',
      title: '3. The 3-Pillar Balance Bars',
      body: 'Tracks your Water, Nature, and Tech totals. Your Balance Bonus equals 1.5× your lowest bar—so keeping all three bars even beats spamming one tile type.',
    },
    {
      id: 'boardWrap',
      pos: 'below',
      title: '4. The Hex Board, Locks & Clusters',
      body: 'Plug dark Lock hexes between two opposite anchors for +4 to +6 bonus. Any 2 or more touching tiles of the same color form a Cluster: 2=+1, 3=+3, 4=+6, 5=+10, 6+=+15 max. Isolated tiles score only half!',
    },
    {
      id: 'zoneMarketWrap',
      extraId: 'zonePartnerStrip',
      pos: 'above',
      title: '5. Teammate Ghost & Shared Market',
      body: 'Just above the shop, your Teammate Bot previews its move as a dashed blue hex (tap Pivot Bot to change it, or Rival: Easy to adjust AI strength). Tap any Shop tile to buy and place on the same turn.',
    },
    {
      id: 'zoneHandWrap',
      pos: 'above',
      title: '6. Your Hand, Sell & Tutor Button',
      body: 'Choose 1 of your 4 hand tiles to place, or SELL an unwanted tile for +2/+4 Cr. Tap Tutor anytime to highlight the best move, then tap LOCK IN TURN!',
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
      if (step.extraId) {
        document.getElementById(step.extraId)?.classList.add('tour-spotlight');
      }
      target.scrollIntoView({ behavior: 'auto', block: 'center' });
    }

    const computePos = () => {
      const rect = target ? target.getBoundingClientRect() : { top: 200, bottom: 300 };
      const vh = window.innerHeight;
      if (step.pos === 'below' && rect.bottom + 185 < vh) {
        setPopPos({ top: Math.max(12, rect.bottom + 12) });
      } else if (step.pos === 'above' && rect.top - 185 > 0) {
        setPopPos({ bottom: Math.max(12, vh - rect.top + 12) });
      } else if (rect.top > vh / 2) {
        setPopPos({ top: 16 });
      } else {
        setPopPos({ bottom: 16 });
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
        className="journal-card fixed left-1/2 z-[90] w-[min(430px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl px-4 py-3.5 text-eco-ink"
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
        <p id="tourPopBody" className="m-0 mb-3 text-[12px] leading-relaxed text-eco-ink">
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
