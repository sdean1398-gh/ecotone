import { useState } from 'react';
import type { RivalDifficulty } from '../contracts';
import { HAS_HERO_ASSET, HERO_ASSET_URL } from '../utils/assetRegistry';
import { BotanicalDivider, CornerSprig } from './JournalOrnament';

interface WelcomeModalProps {
  open: boolean;
  kidsMode: boolean;
  rivalDiff: RivalDifficulty;
  onToggleKids: () => void;
  onChangeDiff: (d: RivalDifficulty) => void;
  onStartTutorial: () => void;
  onSkipToSite: () => void;
  onPlayDaily?: () => void;
  onPlayBasin?: () => void;
}

export function WelcomeModal({
  open,
  kidsMode,
  rivalDiff,
  onToggleKids,
  onChangeDiff,
  onStartTutorial,
  onSkipToSite,
  onPlayDaily,
  onPlayBasin,
}: WelcomeModalProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  if (!open) return null;

  return (
    <div id="welcomeOverlay" className="fixed inset-0 z-[60] flex items-center justify-center bg-[#232B24]/65 p-3">
      <div className="journal-card relative max-h-[94dvh] w-full max-w-[420px] overflow-y-auto rounded-2xl border-t-[6px] border-t-eco-primary p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        {HAS_HERO_ASSET && !heroFailed && (
          <img
            src={HERO_ASSET_URL}
            alt="Illustrated ECOTONE watershed valley"
            onError={() => setHeroFailed(true)}
            className="mb-1.5 aspect-[640/260] w-full rounded-xl border border-[#C9BFA9] object-cover shadow-sm"
          />
        )}
        <BotanicalDivider />
        <div className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-eco-hydro">
          2v2 Ecological Hex Strategy
        </div>
        <h1 className="m-0 mb-2.5 font-serif text-[24px] font-bold leading-tight text-eco-primary">
          Welcome to ECOTONE
        </h1>

        <div className="mb-2 flex items-center justify-between rounded-xl border-[1.5px] border-[#DFB968] bg-eco-techSoft px-3 py-1.5 text-[12px] font-bold text-[#5C3D0B]">
          <span>Primary School Mode (Simple Words)</span>
          <button
            id="btnWelcomeKids"
            type="button"
            onClick={onToggleKids}
            className={`token-btn rounded-full border-[1.5px] border-[#C88A24] px-3 py-0.5 text-[11px] font-extrabold ${
              kidsMode ? 'bg-[#E5A93C] text-[#232B24]' : 'bg-eco-surface text-[#5C3D0B]'
            }`}
          >
            {kidsMode ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="mb-2.5 flex items-center justify-between rounded-xl border-[1.5px] border-eco-border bg-eco-bg px-3 py-1.5 text-[12px] font-bold text-eco-ink">
          <span>Rival Difficulty</span>
          <div className="flex gap-1">
            {(['easy', 'med', 'hard'] as const).map((lvl) => (
              <button
                key={lvl}
                id={lvl === 'easy' ? 'btnDiffEasy' : lvl === 'med' ? 'btnDiffMed' : 'btnDiffHard'}
                type="button"
                onClick={() => onChangeDiff(lvl)}
                className={`token-btn rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  rivalDiff === lvl
                    ? 'border-eco-primary bg-eco-primary text-[#FDFBF6]'
                    : 'border-eco-border bg-eco-surface text-eco-muted'
                }`}
              >
                {lvl === 'easy' ? 'Easy' : lvl === 'med' ? 'Med' : 'Hard'}
              </button>
            ))}
          </div>
        </div>

        <div
          id="welcomeGoalBox"
          className="mb-2.5 rounded-xl border-[1.5px] border-[#96C09A] border-l-4 border-l-eco-primary bg-eco-bioSoft px-3 py-2 text-[12px] leading-snug text-eco-primary"
        >
          {kidsMode ? (
            <>
              <strong>Your Mission:</strong> Team up with your <b>Robot Buddy</b> to clean up the map and score more <b>Points</b> than the Other Team!
            </>
          ) : (
            <>
              <strong>Your Target:</strong> Restore a damaged landscape with your Teammate Bot and beat the Rival Team’s <b>Ecological Durability Score</b> before the final turn!
            </>
          )}
        </div>

        <div id="welcomeSteps" className="mb-3.5 flex flex-col gap-1.5 text-[11.5px] leading-snug text-eco-ink">
          <div className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary font-serif text-[11px] font-bold text-[#FDFBF6]">
              1
            </span>
            <div>
              <strong>{kidsMode ? 'Fill Dark Bonus Spots (+6):' : 'Plug Dark Lock Hexes (+6 Bonus):'}</strong>{' '}
              {kidsMode
                ? 'Put a Marsh between a Factory & River to clean dirty water!'
                : 'Place filters between Factories & Rivers, or bridges between Forests.'}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary font-serif text-[11px] font-bold text-[#FDFBF6]">
              2
            </span>
            <div>
              <strong>{kidsMode ? 'Make Color Groups (2+ Tiles):' : 'Make Clusters (2+ Same-Color Tiles):'}</strong>{' '}
              Touch 2–6 tiles of the same color together for big Cluster bonuses (2=+1, 3=+3, 4=+6, 5=+10, 6+=+15).
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary font-serif text-[11px] font-bold text-[#FDFBF6]">
              3
            </span>
            <div>
              <strong>{kidsMode ? 'Grow All 3 Bars Evenly:' : 'Keep All 3 Bars Even:'}</strong>{' '}
              {kidsMode
                ? 'Your shortest bar gives extra bonus points—don’t only plant trees!'
                : 'Your lowest bar multiplies your score (1.5×)—don’t just plant trees!'}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            id="btnStartTutorial"
            type="button"
            onClick={onStartTutorial}
            className="token-cta rounded-xl px-4 py-2.5 text-[13px] font-extrabold text-[#FDFBF6]"
          >
            ▶ Start 60-Second Interactive Tutorial
          </button>
          <button
            id="btnSkipToGame"
            type="button"
            onClick={onSkipToSite}
            className="token-btn rounded-xl border-[1.5px] border-[#C9BFA9] bg-eco-bg px-4 py-2 text-[12px] font-bold text-eco-ink hover:bg-eco-soil/50"
          >
            Skip — Play Full Site Match (8 Turns)
          </button>
          {(onPlayDaily || onPlayBasin) && (
            <div className="flex gap-2">
              {onPlayDaily && (
                <button
                  id="btnWelcomeDaily"
                  type="button"
                  onClick={onPlayDaily}
                  className="token-btn flex-1 rounded-xl border border-[#8FC0CB] bg-eco-hydroSoft px-3 py-2 text-[11.5px] font-extrabold text-[#145360] hover:bg-[#D2E8EE]"
                >
                  Daily Solo
                </button>
              )}
              {onPlayBasin && (
                <button
                  id="btnWelcomeBasin"
                  type="button"
                  onClick={onPlayBasin}
                  className="token-btn flex-1 rounded-xl border border-[#96C09A] bg-eco-bioSoft px-3 py-2 text-[11.5px] font-extrabold text-eco-primary hover:bg-eco-meadow"
                >
                  Basin (61)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
