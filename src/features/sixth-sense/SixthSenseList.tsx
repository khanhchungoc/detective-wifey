import { createPortal } from 'react-dom';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { useBackLayer } from '../../shared/gestures/backStack';
import { ActionButton } from '../../shared/ui/ActionButton';
import { BottomSheet } from '../../shared/ui/BottomSheet';
import type { hintHistory } from './sixthSense';

type PastHint = ReturnType<typeof hintHistory>[number];

interface SixthSenseListProps {
  hints: readonly PastHint[];
  /** Why a new hint can or cannot be asked for. */
  note: string;
  canAsk: boolean;
  onAsk: () => void;
  onReplay: (hint: PastHint) => void;
  onClose: () => void;
}

/** The hints already given, with the button for one more. */
export function SixthSenseList({ hints, note, canAsk, onAsk, onReplay, onClose }: SixthSenseListProps) {
  useBackLayer(true, onClose);
  const shell = typeof document === 'undefined' ? null : document.querySelector('.phone-shell');
  if (!shell) return null;
  return createPortal(
    // Above the notebook dock. React events bubble out of a portal, so the dock must not see these.
    <div
      data-sixth-sense-list
      className="absolute inset-0 z-[85]"
      onPointerDown={event => event.stopPropagation()}
      onTouchStart={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()}
    >
      <BottomSheet title="Giác quan thứ 6" onClose={onClose}>
        <ul className="space-y-2">
          {hints.map(hint => (
            <li key={hint.nodeId}>
              <button
                type="button"
                onClick={() => onReplay(hint)}
                className="flex min-h-[56px] w-full flex-col items-start gap-1 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-crimson"
              >
                <span className="text-ios-subheadline">{hint.line}</span>
                {hint.pinned && (
                  <span className="flex items-center gap-1 text-ios-caption-1 text-[#007A37]">
                    <IoCheckmarkCircle aria-hidden="true" className="h-4 w-4" />
                    đã ghim
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="py-3 text-center text-ios-footnote text-ios-label-secondary">{note}</p>
        <div className={canAsk ? '' : 'opacity-50'}>
          <ActionButton disabled={!canAsk} onClick={onAsk}>Hỏi thêm</ActionButton>
        </div>
      </BottomSheet>
    </div>,
    shell,
  );
}
