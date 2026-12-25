import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { IoChevronBackOutline, IoChevronForwardOutline } from 'react-icons/io5';

const EVIDENCE_CARD_WIDTH_PCT = 88;
const SWIPE_DISTANCE_PX = 36;
const SWIPE_VELOCITY_PX_PER_MS = 0.35;
const SWIPE_MIN_FLICK_PX = 18;

/** Computes horizontal track offset percentage so neighboring peeking cards stay framed without DOM reads. */
export function getDeckTrackOffsetPct(index: number, count: number): number {
  if (count <= 1 || index <= 0) return 0;
  if (index >= count - 1) return -(count * EVIDENCE_CARD_WIDTH_PCT - 100);
  return -(index * EVIDENCE_CARD_WIDTH_PCT - (100 - EVIDENCE_CARD_WIDTH_PCT) / 2);
}

/** Evaluates a horizontal drag distance and duration into a deck slide delta (-1, 0, or 1). */
export function resolveSwipeStep(dx: number, elapsedMs: number): -1 | 0 | 1 {
  const absDx = Math.abs(dx);
  const isFlick =
    elapsedMs > 0 &&
    absDx >= SWIPE_MIN_FLICK_PX &&
    absDx / elapsedMs >= SWIPE_VELOCITY_PX_PER_MS;
  if (absDx < SWIPE_DISTANCE_PX && !isFlick) return 0;
  return dx < 0 ? 1 : -1;
}

interface EvidenceSwipeDeckProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  renderCard: (item: T) => React.ReactNode;
}

/**
 * Swipeable paper card deck for linked evidence items with zero-reflow pointer tracking.
 */
export function EvidenceSwipeDeck<T>({ items, getKey, renderCard }: EvidenceSwipeDeckProps<T>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lockedAxis: 'x' | 'y' | null;
    currentDx: number;
  } | null>(null);

  const totalItems = items.length;
  const safeIndex = Math.min(activeIndex, Math.max(0, totalItems - 1));
  const baseOffsetPct = getDeckTrackOffsetPct(safeIndex, totalItems);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  const commitOffset = (index: number) => {
    const clamped = Math.max(0, Math.min(totalItems - 1, index));
    if (trackRef.current) {
      trackRef.current.style.transition = '';
      trackRef.current.style.transform = `translate3d(${getDeckTrackOffsetPct(clamped, totalItems)}%, 0, 0)`;
    }
    setActiveIndex(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (totalItems <= 1 || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lockedAxis: null,
      currentDx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.lockedAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        drag.lockedAxis = 'y';
        dragRef.current = null;
        return;
      }
      drag.lockedAxis = 'x';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic or detached pointers.
      }
    }

    const atStartEdge = safeIndex === 0 && dx > 0;
    const atEndEdge = safeIndex === totalItems - 1 && dx < 0;
    const resistedDx = atStartEdge || atEndEdge ? dx * 0.25 : dx;
    drag.currentDx = Math.max(-220, Math.min(220, resistedDx));

    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        const active = dragRef.current;
        if (!active || !trackRef.current) return;
        trackRef.current.style.transition = 'none';
        trackRef.current.style.transform = `translate3d(calc(${baseOffsetPct}% + ${active.currentDx}px), 0, 0)`;
      });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors when capture was not held.
    }

    if (drag.lockedAxis === 'x') {
      const elapsed = performance.now() - drag.startTime;
      const step = cancelled ? 0 : resolveSwipeStep(e.clientX - drag.startX, elapsed);
      commitOffset(safeIndex + step);
    }
    dragRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (totalItems <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitOffset(safeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitOffset(safeIndex + 1);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-typewriter text-ios-caption-2 uppercase tracking-[0.12em] text-game-ink">
          Bằng chứng liên kết
        </h4>
        {totalItems > 1 && (
          <div className="flex items-center">
            <span className="pointer-events-none -mr-2 font-sans text-ios-caption-2 tabular-nums text-game-ink-secondary">
              {safeIndex + 1}/{totalItems}
            </span>
            <button
              type="button"
              onClick={() => commitOffset(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Bằng chứng trước"
              className="group -my-2.5 flex min-h-[44px] min-w-[44px] items-center justify-end pr-0.5 cursor-pointer disabled:opacity-35 disabled:pointer-events-none outline-none"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-game-ink/30 bg-game-paper text-game-ink transition-colors group-hover:border-game-ink group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-game-crimson">
                <IoChevronBackOutline className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => commitOffset(safeIndex + 1)}
              disabled={safeIndex >= totalItems - 1}
              aria-label="Bằng chứng tiếp theo"
              className="group -my-2.5 -mr-3 flex min-h-[44px] min-w-[44px] items-center justify-start pl-0.5 cursor-pointer disabled:opacity-35 disabled:pointer-events-none outline-none"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-game-ink/30 bg-game-paper text-game-ink transition-colors group-hover:border-game-ink group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-game-crimson">
                <IoChevronForwardOutline className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </div>

      <div
        data-swipe-surface=""
        tabIndex={totalItems > 1 ? 0 : undefined}
        role="region"
        aria-roledescription={totalItems > 1 ? 'carousel' : undefined}
        aria-label="Thẻ bằng chứng liên kết"
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={e => finishDrag(e, false)}
        onPointerCancel={e => finishDrag(e, true)}
        className="relative overflow-hidden rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
        style={{ touchAction: totalItems > 1 ? 'pan-y' : 'auto' }}
      >
        <div
          ref={trackRef}
          className={`flex items-stretch ${
            prefersReducedMotion ? 'transition-none' : 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          } ${totalItems > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          style={{
            transform: `translate3d(${baseOffsetPct}%, 0, 0)`,
            willChange: totalItems > 1 ? 'transform' : undefined,
          }}
        >
          {items.map(item => (
            <div
              key={getKey(item)}
              className={totalItems > 1 ? 'w-[88%] shrink-0 px-1.5 flex' : 'w-full shrink-0 flex'}
            >
              {renderCard(item)}
            </div>
          ))}
        </div>
      </div>

      {totalItems > 1 && (
        <div aria-hidden="true" className="flex items-center justify-center gap-2 pt-1">
          {items.map((item, idx) => (
            <span
              key={getKey(item)}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                idx === safeIndex ? 'w-4 bg-game-crimson' : 'w-1.5 bg-game-ink/25'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
