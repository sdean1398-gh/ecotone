import { PILLAR_NAME, TILES, type TileId } from '../contracts';
import { tFact, tName } from '../utils/labels';
import { CornerSprig } from './JournalOrnament';
import { TileIcon } from './TileIcon';

interface FieldGuideModalProps {
  open: boolean;
  kidsMode: boolean;
  onClose: () => void;
}

const ALL_IDS = Object.keys(TILES) as TileId[];

export function FieldGuideModal({ open, kidsMode, onClose }: FieldGuideModalProps) {
  if (!open) return null;

  return (
    <div id="fieldGuideModal" className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-4">
      <div className="journal-card relative max-h-[86vh] w-full max-w-[440px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-2.5 flex items-center justify-between pb-2">
          <h2 className="m-0 font-serif text-[17px] font-bold text-eco-primary">How to Play ECOTONE</h2>
          <button
            id="btnCloseGuide"
            type="button"
            onClick={onClose}
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        <div className="mb-3 flex flex-col gap-1.5 text-[11.5px] leading-snug text-eco-ink">
          <div className="rounded-lg border border-eco-border bg-eco-bg p-2">
            <strong className="text-eco-primary">1. Plug Dark Lock Hexes (+4 to +6):</strong> Place filters between Factories &amp; Rivers, or bridges between Forests.
          </div>
          <div className="rounded-lg border border-eco-border bg-eco-bg p-2">
            <strong className="text-eco-primary">2. Make Clusters (2+ Same-Color):</strong> 2=+1, 3=+3, 4=+6, 5=+10, 6+=+15 max. Isolated tiles score half!
          </div>
          <div className="rounded-lg border border-eco-border bg-eco-bg p-2">
            <strong className="text-eco-primary">3. Balance Bonus (1.5× min):</strong> Your lowest bar (Water, Nature, Tech) multiplies your score!
          </div>
          <div className="rounded-lg border border-eco-border bg-eco-bg p-2">
            <strong className="text-eco-primary">4. Heal Blight &amp; Overhead Cap:</strong> Remediators clear −2 Blight. Passive income caps at 5 Cr/turn net (+1 Cr stipend).
          </div>
        </div>

        <h3 className="mb-2 text-[12px] font-extrabold uppercase tracking-wide text-eco-muted">
          Ecological Tile Catalog (23 Tiles)
        </h3>
        <div className="flex flex-col gap-1.5">
          {ALL_IDS.map((tid) => {
            const td = TILES[tid];
            return (
              <div key={tid} className="flex items-start gap-2 rounded-lg border border-eco-border bg-eco-bg p-2 text-[11px]">
                <TileIcon tid={tid} size={28} className="shrink-0" />
                <div>
                  <div className="font-bold text-eco-ink">
                    {`${tName(tid, kidsMode)} `}
                    <span className="text-[10px] font-semibold text-eco-muted">
                      {`(${PILLAR_NAME[td.pillar]}${td.rarity !== 'ANCHOR' ? ` · ${td.vp} VP · ${td.turns}t` : ''})`}
                    </span>
                  </div>
                  <div className="text-eco-muted">{tFact(tid, kidsMode)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
