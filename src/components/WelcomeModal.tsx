import type { RivalDifficulty } from '../contracts';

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
  if (!open) return null;

  return (
    <div id="welcomeOverlay" className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4">
      <div className="w-full max-w-[420px] rounded-2xl border-t-[6px] border-eco-primary bg-white p-5 shadow-2xl">
        <div className="mb-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-eco-hydro">
          2v2 Ecological Hex Strategy
        </div>
        <h1 className="m-0 mb-3 text-[22px] font-extrabold text-eco-primary">Welcome to ECOTONE</h1>

        <div className="mb-2.5 flex items-center justify-between rounded-xl border-[1.5px] border-yellow-300 bg-yellow-50 px-3 py-2 text-[12px] font-bold text-yellow-950">
          <span>Primary School Mode (Simple Words)</span>
          <button
            id="btnWelcomeKids"
            type="button"
            onClick={onToggleKids}
            className={`rounded-full border-[1.5px] border-yellow-600 px-3 py-0.5 text-[11px] font-extrabold ${
              kidsMode ? 'bg-yellow-400 text-yellow-950' : 'bg-white text-yellow-950'
            }`}
          >
            {kidsMode ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-xl border-[1.5px] border-slate-300 bg-slate-50 px-3 py-2 text-[12px] font-bold text-slate-900">
          <span>Rival Difficulty</span>
          <div className="flex gap-1">
            {(['easy', 'med', 'hard'] as const).map((lvl) => (
              <button
                key={lvl}
                id={lvl === 'easy' ? 'btnDiffEasy' : lvl === 'med' ? 'btnDiffMed' : 'btnDiffHard'}
                type="button"
                onClick={() => onChangeDiff(lvl)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${
                  rivalDiff === lvl
                    ? 'border-eco-primary bg-eco-primary text-white'
                    : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                {lvl === 'easy' ? 'Easy' : lvl === 'med' ? 'Med' : 'Hard'}
              </button>
            ))}
          </div>
        </div>

        <div
          id="welcomeGoalBox"
          className="mb-3 rounded-xl border-[1.5px] border-green-300 bg-green-50 px-3 py-2.5 text-[12.5px] leading-snug text-eco-primary"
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

        <div id="welcomeSteps" className="mb-4 flex flex-col gap-2 text-[12px] leading-snug text-slate-800">
          <div className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary text-[11px] font-extrabold text-white">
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
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary text-[11px] font-extrabold text-white">
              2
            </span>
            <div>
              <strong>{kidsMode ? 'Make Color Groups (2+ Tiles):' : 'Make Clusters (2+ Same-Color Tiles):'}</strong>{' '}
              Touch 2–6 tiles of the same color together for big Cluster bonuses (2=+1, 3=+3, 4=+6, 5=+10, 6+=+15).
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eco-primary text-[11px] font-extrabold text-white">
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
            className="rounded-xl bg-eco-primary px-4 py-3 text-[13px] font-extrabold text-white hover:bg-green-800"
          >
            ▶ Start 60-Second Interactive Tutorial
          </button>
          <button
            id="btnSkipToGame"
            type="button"
            onClick={onSkipToSite}
            className="rounded-xl border-[1.5px] border-slate-300 bg-slate-50 px-4 py-2.5 text-[12px] font-bold text-slate-900 hover:bg-slate-200"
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
                  className="flex-1 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-[11.5px] font-extrabold text-sky-900 hover:bg-sky-100"
                >
                  Daily Solo
                </button>
              )}
              {onPlayBasin && (
                <button
                  id="btnWelcomeBasin"
                  type="button"
                  onClick={onPlayBasin}
                  className="flex-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-[11.5px] font-extrabold text-indigo-900 hover:bg-indigo-100"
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
