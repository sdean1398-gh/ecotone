import type { GameMode } from '../contracts';
import { PillarGlyph } from './JournalOrnament';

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
    <header
      id="zoneTopBar"
      className="border-b-2 border-[#162E1F] bg-gradient-to-b from-[#2A5339] to-[#21422D] px-2.5 py-1.5 text-[#FDFBF6] shadow-sm"
    >
      {/* Row 1: Brand + utility controls (fits cleanly in 390px without overflow) */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 font-serif text-[15px] font-bold tracking-[0.12em]">
          <PillarGlyph kind="compass" size={15} />
          <span>ECOTONE</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            id="btnScout"
            type="button"
            onClick={onToggleScout}
            className={`rounded-md border px-2 py-1 text-[10.5px] font-bold transition-colors ${
              scout
                ? 'border-[#F3E7D3] bg-[#C2410C] text-[#FDFBF6]'
                : 'border-[#FDFBF6]/30 bg-[#FDFBF6]/10 text-[#FDFBF6] hover:bg-[#FDFBF6]/20'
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
                ? 'border-[#E5A93C] bg-[#E5A93C] text-[#232B24]'
                : 'border-[#FDFBF6]/30 bg-[#FDFBF6]/10 text-[#FDFBF6] hover:bg-[#FDFBF6]/20'
            }`}
          >
            {kidsMode ? 'Kids: ON' : 'Kids: OFF'}
          </button>
          <button
            id="btnTutOpen"
            type="button"
            onClick={onOpenTutorial}
            className="rounded-md border border-[#FDFBF6]/30 bg-[#FDFBF6]/10 px-2 py-1 text-[10.5px] font-bold text-[#FDFBF6] hover:bg-[#FDFBF6]/20"
          >
            Tutorial
          </button>
          <button
            id="btnGuide"
            type="button"
            onClick={onOpenGuide}
            className="rounded-md border border-[#FDFBF6]/30 bg-[#FDFBF6]/10 px-2 py-1 text-[10.5px] font-bold text-[#FDFBF6] hover:bg-[#FDFBF6]/20"
          >
            Guide
          </button>
          <button
            id="btnMute"
            type="button"
            onClick={onToggleMute}
            className="rounded-md border border-[#FDFBF6]/30 bg-[#FDFBF6]/10 px-2 py-1 text-[10.5px] font-bold text-[#FDFBF6] hover:bg-[#FDFBF6]/20"
          >
            {muted ? 'Mute' : 'SFX'}
          </button>
        </div>
      </div>

      {/* Row 2: Mode pills */}
      <div className="mt-1.5 flex items-center gap-0.5 rounded-full bg-[#FDFBF6]/15 p-0.5">
        <button
          id="btnModeSite"
          type="button"
          onClick={() => onModeChange('site')}
          className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
            mode === 'site' ? 'bg-[#FDFBF6] text-eco-primary shadow-sm' : 'text-[#FDFBF6]/90 hover:bg-[#FDFBF6]/10'
          }`}
        >
          Site (19)
        </button>
        <button
          id="btnModeWater"
          type="button"
          onClick={() => onModeChange('watershed')}
          className={`flex-1 whitespace-nowrap rounded-full px-1.5 py-1 text-[10px] font-bold transition-colors ${
            mode === 'watershed' ? 'bg-[#FDFBF6] text-eco-primary shadow-sm' : 'text-[#FDFBF6]/90 hover:bg-[#FDFBF6]/10'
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
              mode === 'daily' ? 'bg-[#FDFBF6] text-eco-primary shadow-sm' : 'text-[#FDFBF6]/90 hover:bg-[#FDFBF6]/10'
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
              mode === 'basin' ? 'bg-[#FDFBF6] text-eco-primary shadow-sm' : 'text-[#FDFBF6]/90 hover:bg-[#FDFBF6]/10'
            }`}
          >
            Basin (61)
          </button>
        )}
      </div>
    </header>
  );
}
