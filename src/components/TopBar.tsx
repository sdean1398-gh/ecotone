import type { GameMode } from '../contracts';

interface TopBarProps {
  mode: GameMode;
  scout: boolean;
  kidsMode: boolean;
  muted: boolean;
  onModeChange: (mode: GameMode) => void;
  onToggleScout: () => void;
  onToggleKids: () => void;
  onOpenTutorial: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  dailyCompleted?: boolean;
  dailyStreak?: number;
  showDaily?: boolean;
  showBasin?: boolean;
}

export function TopBar({
  mode,
  scout,
  kidsMode,
  muted,
  onModeChange,
  onToggleScout,
  onToggleKids,
  onOpenTutorial,
  onOpenGuide,
  onToggleMute,
  dailyCompleted = false,
  dailyStreak = 0,
  showDaily = false,
  showBasin = false,
}: TopBarProps) {
  return (
    <header id="zoneTopBar" className="bg-eco-primary px-2.5 py-1.5 text-white">
      {/* Row 1: Brand + utility controls (fits cleanly in 390px without overflow) */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="text-[14px] font-extrabold tracking-[0.09em]">ECOTONE</div>
        <div className="flex items-center gap-1">
          <button
            id="btnScout"
            type="button"
            onClick={onToggleScout}
            className={`rounded-md border px-2 py-1 text-[10.5px] font-bold transition-colors ${
              scout
                ? 'border-orange-200 bg-orange-600 text-white'
                : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            Scout
          </button>
          <button
            id="btnKids"
            type="button"
            onClick={onToggleKids}
            title="Primary School Simple Words Mode"
            className={`rounded-md border px-2 py-1 text-[10.5px] font-bold transition-colors ${
              kidsMode
                ? 'border-yellow-300 bg-yellow-400 text-yellow-950'
                : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {kidsMode ? 'Kids: ON' : 'Kids: OFF'}
          </button>
          <button
            id="btnTutOpen"
            type="button"
            onClick={onOpenTutorial}
            className="rounded-md border border-white/30 bg-white/10 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-white/20"
          >
            Tutorial
          </button>
          <button
            id="btnGuide"
            type="button"
            onClick={onOpenGuide}
            className="rounded-md border border-white/30 bg-white/10 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-white/20"
          >
            Guide
          </button>
          <button
            id="btnMute"
            type="button"
            onClick={onToggleMute}
            className="rounded-md border border-white/30 bg-white/10 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-white/20"
          >
            {muted ? 'Mute' : 'SFX'}
          </button>
        </div>
      </div>

      {/* Row 2: Mode pills */}
      <div className="mt-1.5 flex items-center gap-0.5 rounded-full bg-white/15 p-0.5">
        <button
          id="btnModeSite"
          type="button"
          onClick={() => onModeChange('site')}
          className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
            mode === 'site' ? 'bg-white text-eco-primary shadow-sm' : 'text-white/90 hover:bg-white/10'
          }`}
        >
          Site (19)
        </button>
        <button
          id="btnModeWater"
          type="button"
          onClick={() => onModeChange('watershed')}
          className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
            mode === 'watershed' ? 'bg-white text-eco-primary shadow-sm' : 'text-white/90 hover:bg-white/10'
          }`}
        >
          Water (37)
        </button>
        {showDaily && (
          <button
            id="btnModeDaily"
            type="button"
            onClick={() => onModeChange('daily')}
            className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
              mode === 'daily' ? 'bg-white text-eco-primary shadow-sm' : 'text-white/90 hover:bg-white/10'
            }`}
          >
            Daily{dailyCompleted ? ' ✓' : ''}{dailyStreak > 0 ? ` ${dailyStreak}d` : ''}
          </button>
        )}
        {showBasin && (
          <button
            id="btnModeBasin"
            type="button"
            onClick={() => onModeChange('basin')}
            className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
              mode === 'basin' ? 'bg-white text-eco-primary shadow-sm' : 'text-white/90 hover:bg-white/10'
            }`}
          >
            Basin (61)
          </button>
        )}
      </div>
    </header>
  );
}
