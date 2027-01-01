import { createPortal } from 'react-dom';
import { IoCheckmarkCircle } from 'react-icons/io5';
import { useBackLayer } from '../../shared/gestures/backStack';
import { ActionButton } from '../../shared/ui/ActionButton';
import { BottomSheet } from '../../shared/ui/BottomSheet';
import type { hintHistory } from './sixthSense';

type PastHint = ReturnType<typeof hintHistory>[number];

interface SixthSenseListProps {
  hints: readonly PastHint[];
  usesLeft: number;
  /** Why there is nothing new to ask for, if so. */
  note?: string;
  askLabel: string;
  canAsk: boolean;
  onAsk: () => void;
  onReplay: (hint: PastHint) => void;
  onClose: () => void;
}

/** The hints already given, with the button for one more. */
export function SixthSenseList({ hints, usesLeft, note, askLabel, canAsk, onAsk, onReplay, onClose }: SixthSenseListProps) {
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
      <BottomSheet tone="dark" title="Giác quan thứ 6" onClose={onClose}>
        <ul className="space-y-2">
          {hints.map(hint => (
            <li key={hint.nodeId}>
              <button
                type="button"
                onClick={() => onReplay(hint)}
                className="flex min-h-[56px] w-full flex-col items-start gap-1 rounded-2xl border border-white/15 bg-game-elevated px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber"
              >
                <span className="text-ios-subheadline">{hint.line}</span>
                {hint.pinned && (
                  <span className="flex items-center gap-1 text-ios-caption-1 text-game-emerald">
                    <IoCheckmarkCircle aria-hidden="true" className="h-4 w-4" />
                    đã ghim
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="py-3 text-center text-ios-footnote text-game-text-secondary">
          <p>Còn {usesLeft} lượt giác quan</p>
          {note && <p role="status">{note}</p>}
        </div>
        {/* The grey variant keeps the waiting label readable; a faded red button does not. */}
        <div className="tabular-nums">
          <ActionButton variant={canAsk ? 'primary' : 'secondary'} disabled={!canAsk} onClick={onAsk}>{askLabel}</ActionButton>
        </div>
      </BottomSheet>
    </div>,
    shell,
  );
}
