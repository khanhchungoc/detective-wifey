import { useEffect, useState, type RefObject } from 'react';
import { motion } from 'motion/react';
import { SPOTLIGHT_STEPS, STEP_TARGETS } from './stepTargets';
import type { TutorialStepId } from './types';

export interface Hole {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Room around the bright target for its amber outline. It is visible but not tappable. */
const OUTLINE_ROOM = 6;

/** On screen and not covered by anything except the guide itself. */
function isReachable(element: Element): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return false;
  const front = document.elementsFromPoint(left + width / 2, top + height / 2)
    .find(node => !node.closest('[data-tutorial-step]'));
  return Boolean(front && element.contains(front));
}

/**
 * Follows the target of a spotlight step every frame, because it can mount late, scroll or slide.
 * A touch or key press on the target calls `onPress` and still reaches the game.
 */
export function useSpotlight(step: TutorialStepId | null, guideRef: RefObject<HTMLElement | null>, onPress: () => void): Hole | null {
  const [spot, setSpot] = useState<{ step: TutorialStepId; hole: Hole } | null>(null);
  const active = step && SPOTLIGHT_STEPS.has(step) ? step : null;

  useEffect(() => {
    if (!active) return undefined;
    let target: Element | undefined;
    let last = '';
    let frame = 0;
    const follow = () => {
      target = (STEP_TARGETS[active] ?? [])
        .flatMap(selector => Array.from(document.querySelectorAll(selector)))
        .find(isReachable);
      const origin = guideRef.current?.getBoundingClientRect();
      const rect = target?.getBoundingClientRect();
      const hole = rect && origin
        ? { left: rect.left - origin.left, top: rect.top - origin.top, right: rect.right - origin.left, bottom: rect.bottom - origin.top }
        : null;
      const next = JSON.stringify(hole);
      if (next !== last) {
        last = next;
        setSpot(hole ? { step: active, hole } : null);
      }
      frame = requestAnimationFrame(follow);
    };
    const press = (event: Event) => {
      if (target?.contains(event.target as Node)) onPress();
    };
    follow();
    // pointerdown keeps the long press on the note working; click covers the keyboard.
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('click', press, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('click', press, true);
      setSpot(null);
    };
  }, [active, guideRef, onPress]);

  return spot && spot.step === active ? spot.hole : null;
}

/** The outer ring runs clockwise and the inner one counter-clockwise, which cuts the hole. */
function cutOut(hole: Hole | null, room: number): string | undefined {
  if (!hole) return undefined;
  const [l, t, r, b] = [hole.left - room, hole.top - room, hole.right + room, hole.bottom + room];
  return `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${l}px ${b}px, ${r}px ${b}px, ${r}px ${t}px, ${l}px ${t}px)`;
}

/** Darkens the screen behind the card and swallows every touch outside the hole. */
export const TutorialDim: React.FC<{ hole: Hole | null }> = ({ hole }) => (
  <>
    <div aria-hidden="true" data-tutorial-dim className="pointer-events-none absolute inset-0 -z-10 bg-black/60" style={{ clipPath: cutOut(hole, OUTLINE_ROOM) }} />
    <motion.div
      aria-hidden="true"
      data-tutorial-blocker
      variants={{ exit: { pointerEvents: 'none' } }}
      // Keeps the focus on the card, so Escape still works after a touch here.
      onMouseDown={event => event.preventDefault()}
      className="pointer-events-auto absolute inset-0 -z-10 touch-none"
      style={{ clipPath: cutOut(hole, 0) }}
    />
  </>
);
