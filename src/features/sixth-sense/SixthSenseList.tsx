import { useCallback, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IoCheckmarkCircle, IoClose } from 'react-icons/io5';
import { useSwipeBack } from '../../shared/gestures/useSwipeBack';
import {
  NOTEBOOK_CLOSE_DURATION_MS, NOTEBOOK_OPEN_DURATION_MS, NOTEBOOK_SLIDE_EASING, animateOverlay,
} from '../../shared/motion/anchoredOverlay';
import { ActionButton } from '../../shared/ui/ActionButton';
import { SixthSenseIcon } from '../../shared/ui/SixthSenseIcon';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';
import type { hintHistory } from './sixthSense';

type PastHint = ReturnType<typeof hintHistory>[number];

/** Width of the eye tag. Closed, the drawer shows only the tag, where the eye button is. */
const TAG_WIDTH = 46;
const CLOSED = `translate3d(calc(100% - ${TAG_WIDTH}px), 0, 0)`;

const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

interface SixthSenseListProps {
  /** The box of the eye button. The tag stays level with it. */
  anchor: HTMLElement;
  /** Classes and content of the eye button, for the tag. */
  tagClassName: string;
  tag: ReactNode;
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

/** The hints already given, in a drawer from the right with the button for one more. */
export function SixthSenseList({
  anchor, tagClassName, tag, hints, usesLeft, note, askLabel, canAsk, onAsk, onReplay, onClose,
}: SixthSenseListProps) {
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLButtonElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const animation = useRef<Animation | undefined>(undefined);
  const closing = useRef(false);

  const slide = useCallback((open: boolean, done: () => void) => {
    const drawer = drawerRef.current!;
    const reduced = prefersReducedMotion();
    const duration = open ? NOTEBOOK_OPEN_DURATION_MS : NOTEBOOK_CLOSE_DURATION_MS;
    const scrim = scrimRef.current!;
    scrim.style.opacity = open ? '1' : '0';
    if (!reduced) scrim.animate?.([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { duration, easing: NOTEBOOK_SLIDE_EASING });
    animation.current = animateOverlay(drawer, open, CLOSED, done, animation.current, reduced);
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    slide(false, onClose);
  }, [slide, onClose]);

  useLayoutEffect(() => {
    closing.current = false;
    drawerRef.current!.style.transform = CLOSED;
    slide(true, () => {});
    return () => animation.current?.cancel();
  }, [slide]);

  // Tag level with the eye. The panel starts there too, and moves up if it would leave the screen.
  useLayoutEffect(() => {
    const drawer = drawerRef.current!;
    const panel = panelRef.current!;
    const host = drawer.parentElement!;
    const box = host.getBoundingClientRect();
    const scale = box.height / host.offsetHeight || 1;
    const eyeTop = (anchor.getBoundingClientRect().top - box.top) / scale;
    const status = (host.parentElement!.querySelector('.phone-system-status')?.getBoundingClientRect().height ?? 0) / scale;
    const minTop = Math.max(59, status) + 8;
    const maxTop = host.offsetHeight - panel.offsetHeight - 34;
    panel.style.top = `${Math.max(minTop, Math.min(eyeTop, maxTop))}px`;
    tagRef.current!.style.top = `${eyeTop}px`;
  }, [anchor, hints.length, note]);

  const onKeyDown = useDialogFocus(true, drawerRef, close);
  const swipe = useSwipeBack({ onBack: close });

  return createPortal(
    // Above the notebook dock. React events bubble out of a portal, so the dock must not see these.
    <div
      data-sixth-sense-list
      className="absolute inset-0 z-[85] overflow-hidden"
      onPointerDown={event => event.stopPropagation()}
      onTouchStart={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => { event.stopPropagation(); onKeyDown(event); }}
    >
      <button ref={scrimRef} type="button" tabIndex={-1} aria-hidden="true" onClick={close} className="absolute inset-0 h-full w-full bg-slate-950/75" />
      <div
        {...swipe}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="pointer-events-none absolute inset-y-0 right-0 will-change-transform"
        style={{ width: `calc(80% + ${TAG_WIDTH}px)`, touchAction: 'pan-y' }}
      >
        <div
          ref={panelRef}
          data-sixth-sense-panel
          className="pointer-events-auto absolute right-0 flex max-h-[60%] flex-col rounded-l-[20px] border border-r-0 border-white/15 bg-game-dossier text-game-text shadow-2xl"
          style={{ left: TAG_WIDTH }}
        >
          <header className="flex shrink-0 items-center gap-2 py-1 pl-4 pr-1">
            <SixthSenseIcon className="h-6 w-6 shrink-0 text-game-amber" />
            <h2 id={titleId} className="min-w-0 flex-1 text-ios-headline">Giác quan thứ 6</h2>
            <button type="button" onClick={close} aria-label="Đóng giác quan thứ 6" className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber">
              <IoClose aria-hidden="true" className="h-6 w-6" />
            </button>
          </header>
          <ul className="min-h-0 space-y-2 overflow-y-auto overscroll-contain px-3">
            {hints.map(hint => (
              <li key={hint.nodeId}>
                <button
                  type="button"
                  onClick={() => onReplay(hint)}
                  className="flex min-h-[48px] w-full flex-col items-start justify-center gap-1 rounded-xl border border-white/15 bg-game-elevated px-3 py-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-game-amber"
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
          <footer className="shrink-0 px-3 pb-3">
            <div className="py-2 text-center text-ios-footnote text-game-text-secondary">
              <p>Còn {usesLeft} lượt giác quan</p>
              {note && <p role="status">{note}</p>}
            </div>
            {/* The grey variant keeps the waiting label readable; a faded red button does not. */}
            <div className="mx-auto w-44 tabular-nums">
              <ActionButton variant={canAsk ? 'primary' : 'secondary'} disabled={!canAsk} onClick={onAsk}>{askLabel}</ActionButton>
            </div>
          </footer>
        </div>
        <button
          ref={tagRef}
          type="button"
          data-sixth-sense-tag
          aria-label="Thu bảng gợi ý lại"
          onClick={close}
          className={`pointer-events-auto absolute left-0 ${tagClassName}`}
          style={{ width: TAG_WIDTH, height: 52 }}
        >
          {tag}
        </button>
      </div>
    </div>,
    // The eye button only exists inside the phone shell.
    document.querySelector('.phone-shell')!,
  );
}
