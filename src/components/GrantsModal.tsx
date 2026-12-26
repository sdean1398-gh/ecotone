import type { GrantDef } from '../contracts';
import { curUnit, ptUnit } from '../utils/labels';
import { CornerSprig, PillarGlyph } from './JournalOrnament';

interface GrantsModalProps {
  open: boolean;
  grants: GrantDef[];
  kidsMode: boolean;
  onGrantClick: (gr: GrantDef) => void;
  onClose: () => void;
}

export function GrantsModal({ open, grants, kidsMode, onGrantClick, onClose }: GrantsModalProps) {
  if (!open) return null;
  const pts = ptUnit(kidsMode);
  const unit = curUnit(kidsMode);

  return (
    <div
      id="grantsModal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#232B24]/60 p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="journal-card relative max-h-[84dvh] w-full max-w-[400px] overflow-y-auto rounded-2xl p-4">
        <CornerSprig position="tr" />
        <CornerSprig position="bl" />
        <div className="journal-header mb-3 flex items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <PillarGlyph kind="award" size={18} />
            <div>
              <h2 className="m-0 font-serif text-[17px] font-bold text-eco-primary">
                {kidsMode ? 'Bonus Goals' : 'Public Grants'}
              </h2>
              <p className="m-0 text-[10.5px] text-eco-muted">
                {kidsMode
                  ? 'First team to finish a goal wins bonus Points & Coins!'
                  : 'Complete any objective first to claim its VP and Credit award.'}
              </p>
            </div>
          </div>
          <button
            id="btnCloseGrants"
            type="button"
            onClick={onClose}
            aria-label="Close grants"
            className="token-btn h-7 w-7 shrink-0 rounded-full border border-[#C9BFA9] bg-eco-bg font-extrabold text-eco-ink hover:bg-eco-soil/50"
          >
            ×
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {grants.map((gr) => (
            <button
              key={gr.id}
              type="button"
              data-gid={gr.id}
              onClick={() => onGrantClick(gr)}
              className="grant-ticket flex flex-col gap-1 rounded-xl border border-[#D4C9B2] bg-eco-bg p-3 text-left transition hover:border-eco-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-extrabold text-eco-ink">{gr.name}</span>
                <div className="flex shrink-0 items-center gap-1 text-[10px] font-extrabold tabular-nums">
                  <span className="rounded bg-eco-bioSoft px-1.5 py-0.5 text-eco-primary">
                    {`+${gr.vp} ${pts}`}
                  </span>
                  <span className="rounded bg-eco-hydroSoft px-1.5 py-0.5 text-[#145360]">
                    {`+${gr.cr} ${unit}`}
                  </span>
                </div>
              </div>
              <div className="text-[11px] leading-snug text-eco-muted">{gr.desc}</div>
            </button>
          ))}
          {grants.length === 0 && (
            <div className="rounded-xl border border-eco-border bg-eco-bg p-4 text-center text-[11.5px] font-semibold text-eco-muted">
              {kidsMode ? 'All bonus goals have been won!' : 'All Public Grants claimed!'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
