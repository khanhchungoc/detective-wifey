import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';

/** Fraction of one page the finger must travel before a release counts as a page turn. */
export const PAGE_TURN_RATIO = 0.2;
/** Flick speed (px/s) that turns a page even when the drag distance is short. */
export const FLICK_VELOCITY_PX_S = 450;
/** Movement before a touch is treated as a drag (tap otherwise). */
export const DRAG_START_PX = 8;

export function clampPageIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, index));
}

/**
 * Decides which page a drag release lands on. Moves at most one page.
 * Dragging left (dx < 0) advances to the next page.
 */
export function resolvePagerTarget(params: {
  baseIndex: number;
  dx: number;
  velocityX: number;
  stridePx: number;
  total: number;
}): number {
  const { baseIndex, dx, velocityX, stridePx, total } = params;
  const base = clampPageIndex(baseIndex, total);
  if (stridePx <= 0) return base;
  const travelled = -dx / stridePx;
  let step = 0;
  if (Math.abs(travelled) >= PAGE_TURN_RATIO) {
    step = travelled > 0 ? 1 : -1;
  } else if (Math.abs(velocityX) >= FLICK_VELOCITY_PX_S && Math.abs(dx) >= DRAG_START_PX) {
    step = velocityX < 0 ? 1 : -1;
  }
  return clampPageIndex(base + step, total);
}

/** Elastic resistance past the first/last page so the stack never drags into empty space. */
export function applyRubberBand(pos: number, total: number, resistance = 0.35): number {
  const max = Math.max(0, total - 1);
  if (pos < 0) return pos * resistance;
  if (pos > max) return max + (pos - max) * resistance;
  return pos;
}

const PAGER_DURATION_MS = 300;
const PAGER_REDUCED_MS = 160;
const PAGER_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Horizontal offset between adjacent folders as a percentage of card width. */
const SLOT_PCT = 88;
const MAX_ROTATE_Y_DEG = 52;
const ROTATE_Y_PER_SLOT = 34;
const SCALE_DROP_PER_SLOT = 0.13;

export interface PagerHandlers {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
}

export interface Pager {
  /** Ref callback to attach each folder card for compositor-thread 3D WAAPI transitions. */
  registerCard: (index: number) => (el: HTMLDivElement | null) => void;
  goTo: (index: number) => void;
  handlers: PagerHandlers;
  /** True when the last pointer gesture was a drag, so the following click must be ignored. */
  consumeDragClick: () => boolean;
  surfaceRef: RefObject<HTMLDivElement | null>;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startPos: number;
  lastX: number;
  lastT: number;
  velocityX: number;
  dragging: boolean;
}

/** Pure affine 3D cover-flow transform for a card at `offset = cardIndex - pagerPos` (parent holds perspective). */
export function coverFlowCardTransform(offset: number, reduced: boolean): string {
  if (reduced) return 'translate3d(0%, 0px, 0px)';
  // The card at rest stays flat: a 3D layer of its own can be left half unpainted on Android Chrome.
  if (offset === 0) return 'none';
  const xPct = offset * SLOT_PCT;
  const rotY = Math.max(-MAX_ROTATE_Y_DEG, Math.min(MAX_ROTATE_Y_DEG, -offset * ROTATE_Y_PER_SLOT));
  const scale = 1 - Math.min(Math.abs(offset), 1.4) * SCALE_DROP_PER_SLOT;
  return `translate3d(${xPct.toFixed(2)}%, 0px, 0px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
}

export function coverFlowCardOpacity(offset: number, reduced: boolean): number {
  const abs = Math.abs(offset);
  if (reduced) return abs < 0.5 ? 1 : 0;
  return Math.max(0, 1 - Math.max(0, abs - 1) * 1.2);
}

export function coverFlowCardZIndex(offset: number): number {
  return 20 - Math.round(Math.abs(offset) * 5);
}

export const husbandCardTransform = coverFlowCardTransform;
export const husbandCardOpacity = coverFlowCardOpacity;
export const husbandCardZIndex = coverFlowCardZIndex;

/**
 * 3D cover-flow pager driven by native compositor-thread WAAPI (`element.animate`).
 * Coalesces pointer drags to rAF and uses cubic-bezier curves so WebKit CoreAnimation
 * composites every transition on the GPU without main-thread easing ticks.
 */
export function useCoverFlowPager(params: {
  index: number;
  total: number;
  reduced: boolean;
  /** Page stride as a fraction of the surface width. */
  strideRatio?: number;
  onIndexChange: (index: number) => void;
}): Pager {
  const { index, total, reduced, strideRatio = 0.69, onIndexChange } = params;
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const cardElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const widthRef = useRef(0);
  const currentPosRef = useRef(index);
  const lastZRoundedRef = useRef(index);
  const targetRef = useRef(index);
  const activeAnimsRef = useRef<Animation[]>([]);
  const dragFrameRef = useRef<number | undefined>(undefined);
  const pendingDragPosRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const draggedRef = useRef(false);
  const onChangeRef = useRef(onIndexChange);

  useEffect(() => {
    onChangeRef.current = onIndexChange;
  }, [onIndexChange]);

  useEffect(() => {
    const el = surfaceRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      widthRef.current = entries[0]?.contentRect.width ?? 0;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const stopDragFrame = useCallback(() => {
    if (dragFrameRef.current !== undefined && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(dragFrameRef.current);
    }
    dragFrameRef.current = undefined;
    pendingDragPosRef.current = null;
  }, []);

  const cancelAnims = useCallback(() => {
    stopDragFrame();
    for (const anim of activeAnimsRef.current) {
      anim.cancel();
    }
    activeAnimsRef.current = [];
  }, [stopDragFrame]);

  const applyPos = useCallback(
    (pos: number) => {
      const rounded = Math.round(pos);
      const updateZ = rounded !== lastZRoundedRef.current;
      if (updateZ) lastZRoundedRef.current = rounded;

      for (let i = 0; i < cardElsRef.current.length; i += 1) {
        const el = cardElsRef.current[i];
        if (!el) continue;
        const offset = i - pos;
        el.style.transform = coverFlowCardTransform(offset, reduced);
        el.style.opacity = String(coverFlowCardOpacity(offset, reduced));
        if (updateZ) el.style.zIndex = String(coverFlowCardZIndex(offset));
        el.style.willChange = Math.abs(offset) <= 1.6 ? 'transform, opacity' : '';
      }
    },
    [reduced],
  );

  const scheduleApply = useCallback(
    (pos: number) => {
      pendingDragPosRef.current = pos;
      if (typeof requestAnimationFrame !== 'function') {
        pendingDragPosRef.current = null;
        applyPos(pos);
        return;
      }
      if (dragFrameRef.current !== undefined) return;
      dragFrameRef.current = requestAnimationFrame(() => {
        dragFrameRef.current = undefined;
        const next = pendingDragPosRef.current;
        pendingDragPosRef.current = null;
        if (next !== null) applyPos(next);
      });
    },
    [applyPos],
  );

  const settle = useCallback(
    (target: number) => {
      cancelAnims();
      const fromPos = currentPosRef.current;
      targetRef.current = target;
      currentPosRef.current = target;
      lastZRoundedRef.current = target;

      for (let i = 0; i < cardElsRef.current.length; i += 1) {
        const el = cardElsRef.current[i];
        if (!el) continue;
        const fromOffset = i - fromPos;
        const toOffset = i - target;
        const endTransform = coverFlowCardTransform(toOffset, reduced);
        const endOpacity = coverFlowCardOpacity(toOffset, reduced);

        el.style.transform = endTransform;
        el.style.opacity = String(endOpacity);
        el.style.zIndex = String(coverFlowCardZIndex(toOffset));

        const isVisible = Math.abs(fromOffset) <= 1.6 || Math.abs(toOffset) <= 1.6;
        if (fromPos === target || typeof el.animate !== 'function' || !isVisible) {
          el.style.willChange = '';
          continue;
        }

        el.style.willChange = 'transform, opacity';
        const anim = reduced
          ? el.animate(
              [{ opacity: coverFlowCardOpacity(fromOffset, true) }, { opacity: endOpacity }],
              { duration: PAGER_REDUCED_MS, easing: 'ease-in-out' },
            )
          : el.animate(
              [
                {
                  transform: coverFlowCardTransform(fromOffset, false),
                  opacity: coverFlowCardOpacity(fromOffset, false),
                },
                {
                  transform: endTransform,
                  opacity: endOpacity,
                },
              ],
              { duration: PAGER_DURATION_MS, easing: PAGER_EASE },
            );
        const clearWillChange = () => {
          if (dragFrameRef.current === undefined) el.style.willChange = '';
        };
        anim.onfinish = clearWillChange;
        anim.oncancel = clearWillChange;
        activeAnimsRef.current.push(anim);
      }
    },
    [cancelAnims, reduced],
  );

  useEffect(() => {
    if (targetRef.current !== index) settle(index);
  }, [index, settle]);

  useEffect(() => () => cancelAnims(), [cancelAnims]);

  const registerCard = useCallback(
    (cardIdx: number) => (el: HTMLDivElement | null) => {
      cardElsRef.current[cardIdx] = el;
    },
    [],
  );

  const stride = useCallback(() => widthRef.current * strideRatio, [strideRatio]);

  const handlers = useMemo<PagerHandlers>(
    () => ({
      onPointerDown: (e) => {
        if (total <= 1 || !e.isPrimary) return;
        cancelAnims();
        draggedRef.current = false;
        dragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startPos: currentPosRef.current,
          lastX: e.clientX,
          lastT: e.timeStamp,
          velocityX: 0,
          dragging: false,
        };
      },
      onPointerMove: (e) => {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (!d.dragging) {
          if (Math.abs(dx) < DRAG_START_PX || Math.abs(dx) <= Math.abs(dy)) return;
          d.dragging = true;
          draggedRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const dt = Math.max(1, e.timeStamp - d.lastT);
        const instant = ((e.clientX - d.lastX) / dt) * 1000;
        d.velocityX = d.velocityX * 0.6 + instant * 0.4;
        d.lastX = e.clientX;
        d.lastT = e.timeStamp;
        if (reduced) return;
        const s = stride();
        if (s > 0) {
          const nextPos = applyRubberBand(d.startPos - dx / s, total);
          currentPosRef.current = nextPos;
          scheduleApply(nextPos);
        }
      },
      onPointerUp: (e) => {
        const d = dragRef.current;
        dragRef.current = null;
        if (!d || d.pointerId !== e.pointerId) return;
        if (!d.dragging) {
          settle(clampPageIndex(Math.round(currentPosRef.current), total));
          return;
        }
        const s = stride();
        const target = resolvePagerTarget({
          baseIndex: Math.round(d.startPos),
          dx: e.clientX - d.startX,
          velocityX: d.velocityX,
          stridePx: s,
          total,
        });
        settle(target);
        if (target !== index) onChangeRef.current(target);
      },
      onPointerCancel: (e) => {
        const d = dragRef.current;
        dragRef.current = null;
        if (!d || d.pointerId !== e.pointerId) return;
        settle(clampPageIndex(Math.round(d.startPos), total));
      },
    }),
    [cancelAnims, index, reduced, scheduleApply, settle, stride, total],
  );

  const consumeDragClick = useCallback(() => {
    const wasDrag = draggedRef.current;
    draggedRef.current = false;
    return wasDrag;
  }, []);

  const goTo = useCallback(
    (next: number) => {
      const clamped = clampPageIndex(next, total);
      if (clamped === index) return;
      onChangeRef.current(clamped);
    },
    [index, total],
  );

  return { registerCard, goTo, handlers, consumeDragClick, surfaceRef };
}

export const usePager = useCoverFlowPager;
