import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { IoJournalOutline } from 'react-icons/io5';
import {
  NOTEBOOK_CLOSE_DURATION_MS,
  NOTEBOOK_OPEN_DURATION_MS,
  NOTEBOOK_SLIDE_EASING,
} from '../../shared/motion/anchoredOverlay';
import {
  clampFloatingPoint, floatingDockPosition, floatingVelocity, isFloatingDrag, projectFloatingDock,
  FLOATING_SAMPLE_MS, FLOATING_SETTLE_MS,
  NOTEBOOK_TAB_WIDTH, NOTEBOOK_TAB_HEIGHT,
  type FloatingBounds, type FloatingPoint, type FloatingSample,
} from './floatingControlPosition';

const transform = (point: FloatingPoint) => `translate3d(${point.x}px, ${point.y}px, 0)`;
const OVERLAY_EDGE_INSET = 12;
const OVERLAY_BOTTOM_CLEARANCE = 74;
const POSITION_STORAGE_KEY = 'detective:v2:notebook_tab_position';
/** First position of the tab: above the dock and the last list row, not on top of them. */
const DEFAULT_FRACTION = 0.85;
/** Share of the vertical travel moved by one arrow key press. */
const KEY_STEP = 0.1;

/** Height of the tab as a 0..1 share of its travel, so a saved spot fits every screen size. */
function loadFraction(): number {
  try {
    const value = Number.parseFloat(window.localStorage.getItem(POSITION_STORAGE_KEY) ?? '');
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_FRACTION;
  } catch {
    return DEFAULT_FRACTION;
  }
}

function saveFraction(fraction: number): void {
  try {
    window.localStorage.setItem(POSITION_STORAGE_KEY, String(fraction));
  } catch {
    // Storage is unavailable: the position lasts for this visit only.
  }
}

export function NotebookTab({
  open,
  hidden = false,
  evidenceCount = 0,
  caseNumber = 1,
  onOpen,
  onClose,
  children,
}: {
  open: boolean;
  hidden?: boolean;
  evidenceCount?: number;
  caseNumber?: number;
  onOpen: () => void;
  onClose?: () => void;
  /** Control stacked below the tab. Both move as one block and keep separate taps. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const position = useRef<{ fraction: number }>({ fraction: loadFraction() });
  const bounds = useRef<FloatingBounds>({ left: 0, right: 0, top: 0, bottom: 0 });
  const settling = useRef<Animation | null>(null);
  const frame = useRef<number | null>(null);
  const gesture = useRef<{
    id: number; startX: number; startY: number; origin: FloatingPoint; point: FloatingPoint;
    scaleX: number; scaleY: number; moved: boolean;
    samples: FloatingSample[];
  } | null>(null);
  const suppressClick = useRef(false);
  const wasOpen = useRef(open);
  const openRef = useRef(open);
  openRef.current = open;
  const boardSlide = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const parent = element?.offsetParent as HTMLElement | null;
    if (!element || !parent) return;
    const place = () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      if (gesture.current) suppressClick.current = true;
      gesture.current = null;
      settling.current?.cancel();
      boardSlide.current?.cancel();
      const style = getComputedStyle(parent);
      const scaleY = parent.getBoundingClientRect().height / parent.offsetHeight || 1;
      const statusHeight = (parent.querySelector('.phone-system-status')?.getBoundingClientRect().height ?? 0) / scaleY;
      const left = (parseFloat(style.paddingLeft) || 0) + OVERLAY_EDGE_INSET;
      const top = Math.max(59, statusHeight, parseFloat(style.paddingTop) || 0) + 8;
      const right = Math.max(left, parent.clientWidth - NOTEBOOK_TAB_WIDTH - (parseFloat(style.paddingRight) || 0));
      const bottom = Math.max(top, parent.clientHeight - (element.offsetHeight || NOTEBOOK_TAB_HEIGHT) - Math.max(34, parseFloat(style.paddingBottom) || 0) - OVERLAY_BOTTOM_CLEARANCE);
      bounds.current = { left, right, top, bottom };
      const docked = floatingDockPosition('right', position.current.fraction, bounds.current);
      element.dataset.dockY = String(docked.y);
      element.style.transform = transform(openRef.current ? { x: -NOTEBOOK_TAB_WIDTH, y: docked.y } : docked);
      element.dataset.edge = 'right';
      element.dataset.floating = 'false';
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(parent);
    return () => {
      observer.disconnect();
      settling.current?.cancel();
      boardSlide.current?.cancel();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  // Glide the pull tab in lockstep with the board's leading edge when opening or closing
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (wasOpen.current === open) return;
    wasOpen.current = open;

    const docked = floatingDockPosition('right', position.current.fraction, bounds.current);
    element.dataset.dockY = String(docked.y);
    const closedTransform = transform(docked);
    const openTransform = transform({ x: -NOTEBOOK_TAB_WIDTH, y: docked.y });
    const toTransform = open ? openTransform : closedTransform;

    const isSliding = Boolean(boardSlide.current && boardSlide.current.playState === 'running');
    const styleTransform = !isSliding ? element.style.transform : '';
    const computed = styleTransform && styleTransform !== 'none' ? styleTransform : getComputedStyle(element).transform;
    const fromTransform = computed && computed !== 'none'
      ? computed
      : (open ? closedTransform : openTransform);

    boardSlide.current?.cancel();
    element.style.removeProperty('transition');
    element.style.transform = toTransform;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !element.animate) return;

    const anim = element.animate(
      [
        { transform: fromTransform, opacity: 1 },
        { transform: toTransform, opacity: 1 },
      ],
      {
        duration: open ? NOTEBOOK_OPEN_DURATION_MS : NOTEBOOK_CLOSE_DURATION_MS,
        easing: NOTEBOOK_SLIDE_EASING,
      },
    );
    boardSlide.current = anim;
    anim.onfinish = () => {
      if (boardSlide.current === anim) boardSlide.current = null;
    };
  }, [open]);

  const finish = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const dx = (event.clientX - active.startX) / active.scaleX;
    const dy = (event.clientY - active.startY) / active.scaleY;
    const cancelled = event.type !== 'pointerup';
    active.moved ||= isFloatingDrag(dx, dy);
    suppressClick.current = active.moved || cancelled;
    // A tap opens from onClick: opening on touch pointerup let the follow-up click land on the board backdrop and close it.
    if (!active.moved && !cancelled) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const velocity = floatingVelocity(active.samples, { x: event.clientX / active.scaleX, y: event.clientY / active.scaleY, time: event.timeStamp });
    const button = event.currentTarget;
    const from = transform(active.point);
    settling.current?.cancel();
    button.dataset.floating = 'false';

    const point = cancelled ? active.point : clampFloatingPoint({ x: bounds.current.right, y: active.origin.y + dy }, bounds.current);
    const dock = projectFloatingDock(point, velocity, bounds.current, !cancelled && !reduced);
    position.current = { fraction: dock.fraction };
    if (!cancelled) saveFraction(dock.fraction);
    const dockedPoint = floatingDockPosition('right', dock.fraction, bounds.current);
    const to = transform(dockedPoint);
    button.dataset.dockY = String(dockedPoint.y);
    button.dataset.edge = 'right';
    button.style.transform = to;
    if (!reduced && button.animate) {
      settling.current = button.animate([{ transform: from }, { transform: to }],
        { duration: FLOATING_SETTLE_MS, easing: NOTEBOOK_SLIDE_EASING });
    }
  };

  const moveByKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const direction = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    event.stopPropagation();
    const fraction = Math.min(1, Math.max(0, position.current.fraction + direction * KEY_STEP));
    position.current = { fraction };
    saveFraction(fraction);
    const docked = floatingDockPosition('right', fraction, bounds.current);
    event.currentTarget.dataset.dockY = String(docked.y);
    event.currentTarget.style.transform = transform(docked);
  };

  const formattedCase = String(Math.max(1, caseNumber)).padStart(2, '0');
  const isDisabled = hidden || open;

  return (
    <div
      ref={ref}
      data-notebook-dock
      data-edge="right"
      data-floating="false"
      onKeyDown={moveByKey}
      className="absolute left-0 top-0 z-[80] flex cursor-grab flex-col active:cursor-grabbing transition-opacity duration-200"
      style={{
        width: NOTEBOOK_TAB_WIDTH,
        touchAction: 'none',
        opacity: isDisabled ? 0 : 1,
        pointerEvents: isDisabled ? 'none' : 'auto',
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
      }}
      inert={isDisabled}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.stopPropagation();
        const block = event.currentTarget;
        const parent = block.offsetParent as HTMLElement | null;
        if (!parent) return;
        const rect = block.getBoundingClientRect(), host = parent.getBoundingClientRect();
        const scaleX = host.width / parent.offsetWidth || 1, scaleY = host.height / parent.offsetHeight || 1;
        const surfaceWidth = parent.offsetWidth || host.width || 390;
        const surfaceHeight = parent.offsetHeight || host.height || 844;
        if (bounds.current.right === 0 && surfaceWidth > 0) {
          bounds.current = {
            left: OVERLAY_EDGE_INSET,
            right: Math.max(OVERLAY_EDGE_INSET, surfaceWidth - NOTEBOOK_TAB_WIDTH),
            top: 67,
            bottom: Math.max(67, surfaceHeight - (block.offsetHeight || NOTEBOOK_TAB_HEIGHT) - OVERLAY_BOTTOM_CLEARANCE),
          };
        }
        const point = { x: (rect.left - host.left) / scaleX - parent.clientLeft, y: (rect.top - host.top) / scaleY - parent.clientTop };
        settling.current?.cancel();
        block.style.transform = transform(point);
        gesture.current = {
          id: event.pointerId, startX: event.clientX, startY: event.clientY, origin: point, point,
          scaleX, scaleY, moved: false,
          samples: [{ x: event.clientX / scaleX, y: event.clientY / scaleY, time: event.timeStamp }],
        };
        suppressClick.current = false;
        // Capture on the pressed button, so a tap still clicks that button.
        const pressed = (event.target as Element).closest?.('button') ?? block;
        try { pressed.setPointerCapture(event.pointerId); } catch { /* synthetic pointer */ }
      }}
      onPointerMove={event => {
        const active = gesture.current;
        if (!active || active.id !== event.pointerId) return;
        event.stopPropagation?.();
        const dx = (event.clientX - active.startX) / active.scaleX, dy = (event.clientY - active.startY) / active.scaleY;
        active.samples = active.samples.filter(sample => event.timeStamp - sample.time <= FLOATING_SAMPLE_MS);
        active.samples.push({ x: event.clientX / active.scaleX, y: event.clientY / active.scaleY, time: event.timeStamp });
        active.moved ||= isFloatingDrag(dx, dy);
        if (!active.moved) return;
        event.currentTarget.dataset.floating = 'true';
        active.point = clampFloatingPoint({ x: bounds.current.right, y: active.origin.y + dy }, bounds.current);
        if (ref.current) ref.current.style.transform = transform(active.point);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onClickCapture={event => {
        if (suppressClick.current && event.detail !== 0) {
          suppressClick.current = false;
          event.stopPropagation();
          event.preventDefault();
        }
      }}
    >
      <button
        data-notebook-tab
        data-ui-click
        type="button"
        aria-label={open ? 'Đóng bảng manh mối' : `Mở bảng manh mối Vụ án ${formattedCase} (${evidenceCount} manh mối)`}
        aria-haspopup="dialog"
        aria-expanded={open}
        tabIndex={isDisabled ? -1 : 0}
        aria-hidden={isDisabled}
        title="Sổ tay điều tra - Chạm để mở bảng manh mối, kéo dọc hoặc dùng phím mũi tên để di chuyển"
        aria-keyshortcuts="ArrowUp ArrowDown"
        className="group relative flex items-center justify-end focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber"
        style={{ height: NOTEBOOK_TAB_HEIGHT }}
        onClick={event => {
          event.stopPropagation();
          settling.current?.cancel();
          if (open) onClose?.();
          else onOpen();
        }}
      >
        <span
          data-tab-surface
          aria-hidden="true"
          className={`pointer-events-none relative flex h-full w-full items-center justify-center rounded-l-[12px] rounded-r-none border border-r-0 border-white/15 bg-game-backdrop/95 text-game-text shadow-[-4px_6px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 group-active:scale-95 ${children ? 'rounded-bl-none border-b-0' : ''}`}
        >
        <IoJournalOutline className="h-[22px] w-[22px]" />
        <span
          data-evidence-badge
          className={`absolute -left-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-ios-caption-2 font-semibold leading-none tabular-nums ring-2 ring-game-backdrop ${
            evidenceCount > 0 ? 'bg-game-crimson-deep text-white' : 'bg-game-ink-secondary text-white'
          }`}
        >
          {evidenceCount}
        </span>
      </span>
      </button>
      {children && <div style={{ height: NOTEBOOK_TAB_HEIGHT }} onClick={event => event.stopPropagation()}>{children}</div>}
    </div>
  );
}
