import { DIFF_LABELS, type GameMode, type RivalDifficulty } from '../contracts';
import { CornerSprig } from './JournalOrnament';

interface MatchMenuDrawerProps {
  open: boolean;
  mode: GameMode;
  kidsMode: boolean;
  rivalDiff: RivalDifficulty;
  muted: boolean;
  dailyCompleted?: boolean;
  dailyStreak?: number;
  onModeChange: (m: GameMode) => void;
  onToggleKids: () => void;
  onChangeDiff: (lvl: RivalDifficulty) => void;
  onCycleDiff: () => void;
  onToggleMute: () => void;
  onNewMatch: () => void;
  onOpenTutorial: () => void;
  onOpenGuide: () => void;
  onClose: () => void;
}

const MODE_OPTIONS: { id: GameMode; domId: string; title: string; meta: string }[] = [
  { id: 'site', domId: 'btnModeSite', title: 'Site (19)', meta: 'Quick · 8 turns' },
  { id: 'watershed', domId: 'btnModeWater', title: 'Water (37)', meta: 'Full · 13 turns' },
  { id: 'daily', domId: 'btnModeDaily', title: 'Daily', meta: 'Solo seed · 13t' },
  { id: 'basin', domId: 'btnModeBasin', title: 'Basin (61)', meta: 'Lab + Missions' },
];

export function MatchMenuDrawer({
  open,
  mode,
  kidsMode,
  rivalDiff,
  muted,
  dailyCompleted = false,
  dailyStreak = 0,
  onModeChange,
  onToggleKids,
  onChangeDiff,
  onCycleDiff,
  onToggleMute,
  onNewMatch,
  onOpenTutorial,
  onOpenGuide,
  onClose,
}: MatchMenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      id="matchMenuDrawer"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#232B24]/60 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="journal-card relative max-h-[90dvh] w-full max-w-[380px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-3 flex items-center justify-between pb-2">
          <div>
            <h2 className="m-0 font-serif text-[19px] font-bold tracking-[0.06em] text-eco-primary">
              ECOTONE
            </h2>
            <p className="m-0 text-[10.5px] font-semibold text-eco-muted">
              {kidsMode ? 'Pick a map or change settings' : 'Match Modes, Settings & Field Tools'}
            </p>
          </div>
          <button
            id="btnCloseMenu"
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mb-3">
          <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-eco-muted">
            {kidsMode ? 'Maps' : 'Game Modes'}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.id;
              const label =
                opt.id === 'daily'
                  ? `Daily${dailyCompleted ? ' ✓' : ''}${dailyStreak > 0 ? ` ${dailyStreak}d` : ''}`
                  : opt.title;
              return (
                <button
                  key={opt.id}
                  id={opt.domId}
                  type="button"
                  onClick={() => {
                    onModeChange(opt.id);
                    onClose();
                  }}
                  className={`token-btn flex flex-col items-start rounded-xl border-[1.5px] px-2.5 py-2 text-left transition ${
                    active
                      ? 'border-eco-primary bg-eco-meadow text-eco-primary shadow-sm'
                      : 'border-eco-border bg-eco-bg text-eco-ink hover:border-eco-primary'
                  }`}
                >
                  <span className="text-[12px] font-extrabold">{label}</span>
                  <span className="text-[10px] font-semibold text-eco-muted">{opt.meta}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings */}
        <div className="mb-3 flex flex-col gap-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-eco-muted">
            Settings
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#DFB968] bg-eco-techSoft px-3 py-2 text-[11.5px] font-bold text-[#5C3D0B]">
            <span>Primary School Mode</span>
            <button
              id="btnKids"
              type="button"
              onClick={onToggleKids}
              title="Primary School Simple Words Mode"
              className={`token-btn rounded-full border-[1.5px] px-3 py-0.5 text-[11px] font-extrabold ${
                kidsMode
                  ? 'border-[#C88A24] bg-[#E5A93C] text-[#232B24]'
                  : 'border-[#C88A24] bg-eco-surface text-[#5C3D0B]'
              }`}
            >
              {kidsMode ? 'Kids: ON' : 'Kids: OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-eco-border bg-eco-bg px-3 py-2 text-[11.5px] font-bold text-eco-ink">
            <button
              id="btnHudDiff"
              type="button"
              onClick={onCycleDiff}
              title="Cycle Rival AI Difficulty"
              className="text-left hover:text-eco-primary"
            >
              {`Rival: ${DIFF_LABELS[rivalDiff]}`}
            </button>
            <div className="flex gap-1">
              {(['easy', 'med', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeDiff(lvl)}
                  className={`token-btn rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${
                    rivalDiff === lvl
                      ? 'border-eco-primary bg-eco-primary text-[#FDFBF6]'
                      : 'border-eco-border bg-eco-surface text-eco-muted'
                  }`}
                >
                  {DIFF_LABELS[lvl]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-eco-border bg-eco-bg px-3 py-2 text-[11.5px] font-bold text-eco-ink">
            <span>Sound Effects</span>
            <button
              id="btnMute"
              type="button"
              onClick={onToggleMute}
              className="token-btn rounded-full border border-eco-border bg-eco-surface px-3 py-0.5 text-[11px] font-extrabold text-eco-ink hover:bg-eco-soil/50"
            >
              {muted ? 'Mute' : 'SFX'}
            </button>
          </div>
        </div>

        {/* Actions & Learning */}
        <div className="flex flex-col gap-1.5 border-t border-eco-border pt-2.5">
          <div className="flex gap-1.5">
            <button
              id="btnTutOpen"
              type="button"
              onClick={() => {
                onClose();
                onOpenTutorial();
              }}
              className="token-btn flex-1 rounded-xl border border-[#8FC0CB] bg-eco-hydroSoft px-2.5 py-2 text-[11.5px] font-extrabold text-[#145360] hover:bg-[#D2E8EE]"
            >
              Interactive Tutorial
            </button>
            <button
              id="btnGuide"
              type="button"
              onClick={() => {
                onClose();
                onOpenGuide();
              }}
              className="token-btn flex-1 rounded-xl border border-eco-border bg-eco-bg px-2.5 py-2 text-[11.5px] font-extrabold text-eco-ink hover:bg-eco-soil/50"
            >
              Field Guide
            </button>
          </div>
          <button
            id="btnReset"
            type="button"
            onClick={() => {
              onClose();
              onNewMatch();
            }}
            className="token-cta w-full rounded-xl px-3 py-2.5 text-[12px] font-extrabold text-[#FDFBF6]"
          >
            New Match (Fresh Map)
          </button>
        </div>
      </div>
    </div>
  );
}
