import { useEffect, useRef, useState } from 'react';
import {
  IoChevronDown,
  IoChevronUp,
  IoContractOutline,
  IoDocumentTextOutline,
  IoExpandOutline,
  IoHomeOutline,
  IoLayersOutline,
  IoRefreshOutline,
} from 'react-icons/io5';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';

export const isControlSwipe = (dx: number, dy: number, direction: 'down' | 'up') =>
  (direction === 'down' ? dy : -dy) >= 44 && Math.abs(dy) > Math.abs(dx) * 1.25;

export const NOTIFICATION_HINT_KEY = 'detective_notification_swiped_down';

const ACTION_TAP_FEEDBACK_MS = 95;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const getStorage = (): Storage | null => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // blocked by security policy or environment
  }
  return null;
};

export function isNotificationHintSeen(): boolean {
  const storage = getStorage();
  return Boolean(storage?.getItem(NOTIFICATION_HINT_KEY) === 'true');
}

export function setNotificationHintSeen(): void {
  const storage = getStorage();
  try {
    storage?.setItem(NOTIFICATION_HINT_KEY, 'true');
  } catch {
    // local storage unavailable
  }
}

export function ControlCenter({
  disabled,
  isFullscreen,
  showStatusBar = true,
  onToggleFullscreen,
  onGoHome,
  onOpenLevels,
  onOpenBriefing,
  onRestartLevel,
  open: controlledOpen,
  onOpenChange,
}: {
  disabled: boolean;
  isFullscreen: boolean;
  showStatusBar?: boolean;
  onToggleFullscreen: () => void;
  onGoHome: () => void;
  onOpenLevels: () => void;
  onOpenBriefing?: () => void;
  onRestartLevel?: () => void;
  open?: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const shouldReduceMotion = prefersReducedMotion();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const [initialHint, setInitialHint] = useState(() => !isNotificationHintSeen());
  const [pendingChevron, setPendingChevron] = useState(false);
  const [pendingActionIndex, setPendingActionIndex] = useState<number | null>(null);
  const [instantClose, setInstantClose] = useState(false);
  const pendingChevronTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingActionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClick = useRef(false);
  const panelSwipeStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressActionClick = useRef(false);
  const hadOpened = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const change = (next: boolean, instant = false) => {
    setInstantClose(instant);
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange(next);
  };

  useEffect(() => {
    if (open) {
      hadOpened.current = true;
      setPendingChevron(false);
      setPendingActionIndex(null);
      setInstantClose(false);
      if (pendingChevronTimer.current) {
        clearTimeout(pendingChevronTimer.current);
        pendingChevronTimer.current = null;
      }
    } else {
      setPendingActionIndex(null);
      if (pendingActionTimer.current) {
        clearTimeout(pendingActionTimer.current);
        pendingActionTimer.current = null;
      }
      if (hadOpened.current) {
        document.querySelector<HTMLElement>('[data-control-center-trigger]')?.focus({ preventScroll: true });
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (pendingChevronTimer.current) {
        clearTimeout(pendingChevronTimer.current);
      }
      if (pendingActionTimer.current) {
        clearTimeout(pendingActionTimer.current);
      }
    };
  }, []);

  const onKeyDown = useDialogFocus(open, dialogRef, () => change(false));

  const handleTriggerOpen = () => {
    if (initialHint) {
      setInitialHint(false);
      setNotificationHintSeen();
    }
    setPendingChevron(false);
    if (pendingChevronTimer.current) {
      clearTimeout(pendingChevronTimer.current);
      pendingChevronTimer.current = null;
    }
    change(true);
  };

  const handleSwipeDown = () => {
    if (showStatusBar) {
      handleTriggerOpen();
      return;
    }

    if (pendingChevron) {
      handleTriggerOpen();
    } else {
      if (initialHint) {
        setInitialHint(false);
        setNotificationHintSeen();
      }
      setPendingChevron(true);
      if (pendingChevronTimer.current) {
        clearTimeout(pendingChevronTimer.current);
      }
      pendingChevronTimer.current = setTimeout(() => {
        setPendingChevron(false);
        pendingChevronTimer.current = null;
      }, 3500);
    }
  };

  const actions = [
    { label: isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình', icon: isFullscreen ? IoContractOutline : IoExpandOutline, run: onToggleFullscreen, opensOverlayOrNavigates: false },
    ...(onOpenBriefing ? [{ label: 'Hồ sơ vụ án', icon: IoDocumentTextOutline, run: onOpenBriefing, opensOverlayOrNavigates: true }] : []),
    { label: 'Chọn màn chơi', icon: IoLayersOutline, run: onOpenLevels, opensOverlayOrNavigates: true },
    ...(onRestartLevel ? [{ label: 'Chơi lại', icon: IoRefreshOutline, run: onRestartLevel, opensOverlayOrNavigates: true }] : []),
    { label: 'Màn hình chính', icon: IoHomeOutline, run: onGoHome, opensOverlayOrNavigates: true },
  ];

  const handleActionClick = (index: number, run: () => void, opensOverlayOrNavigates: boolean) => {
    if (suppressActionClick.current) {
      suppressActionClick.current = false;
      return;
    }
    if (pendingActionIndex !== null) return;

    if (shouldReduceMotion) {
      change(false, opensOverlayOrNavigates);
      run();
      return;
    }

    setPendingActionIndex(index);
    pendingActionTimer.current = setTimeout(() => {
      pendingActionTimer.current = null;
      change(false, opensOverlayOrNavigates);
      run();
    }, ACTION_TAP_FEEDBACK_MS);
  };

  const showChevron = (!showStatusBar && pendingChevron) || (showStatusBar && initialHint);

  return <>
    <button data-control-center-trigger type="button" aria-label="Mở trung tâm điều khiển"
      aria-haspopup="dialog" aria-expanded={open} disabled={disabled} tabIndex={open ? -1 : 0}
      className={`absolute top-0 z-40 flex h-[var(--phone-system-top,59px)] min-h-[44px] items-start justify-center text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${
        showStatusBar ? 'inset-x-0' : 'left-1/2 -translate-x-1/2 w-28'
      }`}
      style={{ touchAction: 'none', top: 'env(safe-area-inset-top, 0px)', pointerEvents: disabled || open ? 'none' : 'auto' }}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.stopPropagation(); suppressClick.current = false;
        start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerUp={event => {
        const active = start.current;
        start.current = null;
        if (!active || active.id !== event.pointerId) return;
        const dx = event.clientX - active.x, dy = event.clientY - active.y;
        suppressClick.current = Math.hypot(dx, dy) > 6;
        if (isControlSwipe(dx, dy, 'down')) handleSwipeDown();
      }} onPointerCancel={() => { start.current = null; suppressClick.current = true; }}
      onClick={event => {
        event.stopPropagation();
      }}>
      {showChevron && (
        <span
          data-notification-swipe-hint
          className="glass-elevated mt-1 flex h-4 w-7 items-center justify-center rounded-full text-white/90 animate-[bounce_1s_ease-in-out_3]"
          aria-hidden="true"
        >
          <IoChevronDown className="h-3 w-3" />
        </span>
      )}
    </button>

    <div
      ref={dialogRef}
      inert={!open}
      role="dialog"
      aria-modal={open}
      aria-hidden={!open}
      aria-label="Trung tâm điều khiển"
      className="absolute inset-0 z-50 overflow-hidden"
      style={{ pointerEvents: open ? 'auto' : 'none' }}
      onKeyDown={onKeyDown}
    >
      {/* 1. Frosted iOS 27 Liquid Glass backdrop scrim */}
      <div
        className={`glass-scrim absolute inset-0 ease-out ${
          instantClose ? 'transition-none' : 'transition-opacity duration-300'
        } ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ touchAction: 'none' }}
        onClick={() => change(false)}
      />

      {/* 2. Interactive sliding panel with authentic iOS banner spring curve */}
      <div
        data-dropdown-panel
        className={`absolute inset-0 flex flex-col justify-start ${
          instantClose ? 'transition-none' : 'transition-transform duration-300'
        } ${
          open ? 'translate-y-0 pointer-events-auto' : '-translate-y-full pointer-events-none'
        }`}
        style={{
          touchAction: 'none',
          transitionTimingFunction: open ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.32, 0.72, 0, 1)',
        }}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return;
          if ((event.target as HTMLElement | null)?.closest('button, a, input, [role="button"]')) {
            return;
          }
          suppressActionClick.current = false;
          panelSwipeStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
          if (!(event.target instanceof Element && event.target.closest('button'))) {
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // fallback if pointer capture is unsupported
            }
          }
        }}
        onPointerUp={event => {
          const active = panelSwipeStart.current;
          panelSwipeStart.current = null;
          if (!active || active.id !== event.pointerId) return;
          const dx = event.clientX - active.x;
          const dy = event.clientY - active.y;
          if (Math.hypot(dx, dy) > 8) {
            suppressActionClick.current = true;
          }
          if (
            isControlSwipe(dx, dy, 'up') ||
            (dy <= -36 && Math.abs(dy) > Math.abs(dx) * 1.1) ||
            (dx >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25)
          ) {
            change(false);
          }
        }}
        onPointerCancel={() => {
          panelSwipeStart.current = null;
          suppressActionClick.current = true;
        }}
        onClick={event => {
          if (suppressActionClick.current) {
            suppressActionClick.current = false;
            return;
          }
          if (event.target === event.currentTarget) {
            change(false);
          }
        }}
      >
        <section
          className="mx-auto flex w-full max-w-md flex-col px-6 text-white"
          style={{ paddingTop: 'max(72px, calc(env(safe-area-inset-top, 0px) + 40px))' }}
        >
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">Trung tâm điều khiển</h2>
          <div className="grid grid-cols-2 gap-3">
            {actions.map(({ label, icon: Icon, run, opensOverlayOrNavigates }, index) => {
              const isPending = pendingActionIndex === index;
              return (
                <button
                  key={index}
                  type="button"
                  data-cc-action={index}
                  data-pressed={isPending ? 'true' : undefined}
                  aria-busy={isPending || undefined}
                  className={`glass-subtle flex min-h-[120px] flex-col items-start justify-between rounded-[28px] p-5 text-left transition-[transform,background-color] duration-150 ease-out active:scale-[0.94] data-[pressed=true]:scale-[0.94] data-[pressed=true]:bg-white/25 motion-reduce:transition-colors motion-reduce:active:scale-100 motion-reduce:data-[pressed=true]:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    isPending ? 'bg-white/25' : ''
                  } ${index === 0 ? 'col-span-2' : ''}`}
                  onClick={() => handleActionClick(index, run, opensOverlayOrNavigates)}
                >
                  {isPending ? (
                    <span
                      aria-hidden="true"
                      data-cc-spinner="true"
                      className="h-8 w-8 rounded-full border-2 border-white/30 border-t-white animate-spin"
                    />
                  ) : (
                    <Icon aria-hidden className="h-8 w-8" />
                  )}
                  <span className="mt-3 text-sm font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-label="Đóng trung tâm điều khiển"
            onClick={() => {
              if (suppressActionClick.current) {
                suppressActionClick.current = false;
                return;
              }
              change(false);
            }}
            className="mt-8 flex min-h-11 items-center justify-center self-center rounded-full px-8 transition-[transform,background-color] duration-150 ease-out hover:bg-white/15 active:scale-90 motion-reduce:transition-colors motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <IoChevronUp aria-hidden className="h-6 w-6" />
          </button>
        </section>
      </div>
    </div>
  </>;
}
