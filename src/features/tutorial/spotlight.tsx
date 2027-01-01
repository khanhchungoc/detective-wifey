import { useEffect, useState, type RefObject } from 'react';
import { motion } from 'motion/react';
import { ANCHORED_STEPS, SPOTLIGHT_STEPS, STEP_TAP_ROOM, STEP_TARGETS } from './stepTargets';
import type { TutorialStepId } from './types';

export interface Hole {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Where a card next to its target goes, from the top of the screen. */
export interface CardSpot {
  side: 'above' | 'below';
  top: number;
}

/** Room around the bright target for its amber outline. It is visible but not tappable. */
const OUTLINE_ROOM = 6;
/** Distance from the card to the target, so the outline stays clear. */
const CARD_GAP = OUTLINE_ROOM + 6;
/** Distance from the card to the screen edges, inside the safe areas. */
const EDGE = 8;
/** The card ignores smaller moves, such as the bobbing pull tab. Must stay below CARD_GAP - OUTLINE_ROOM. */
const STILL = 4;

/** On screen and not covered by anything except the guide itself. */
function isReachable(element: Element): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return false;
  const front = document.elementsFromPoint(left + width / 2, top + height / 2)
    .find(node => !node.closest('[data-tutorial-step]'));
  return Boolean(front && element.contains(front));
}

/** The box around all elements, seen from the guide. */
function boxAround(elements: readonly Element[], origin: DOMRect, room: number): Hole {
  const rects = elements.map(element => element.getBoundingClientRect());
  return {
    left: Math.min(...rects.map(r => r.left)) - origin.left - room,
    top: Math.min(...rects.map(r => r.top)) - origin.top - room,
    right: Math.max(...rects.map(r => r.right)) - origin.left + room,
    bottom: Math.max(...rects.map(r => r.bottom)) - origin.top + room,
  };
}

/** Above or below the box. It keeps its side while it fits there. Null if neither side has room. */
function placeCard(box: Hole, guide: HTMLElement, previous: CardSpot | null): CardSpot | null {
  const card = guide.querySelector<HTMLElement>('[data-tutorial-card]');
  if (!card) return null;
  // The guide carries the safe areas as scroll padding, which gives them here in pixels.
  const safe = getComputedStyle(guide);
  const min = (parseFloat(safe.scrollPaddingTop) || 0) + EDGE;
  const max = guide.clientHeight - (parseFloat(safe.scrollPaddingBottom) || 0) - EDGE;
  const height = card.offsetHeight;
  const below = max - box.bottom - CARD_GAP;
  const above = box.top - CARD_GAP - min;
  const fits = (side: CardSpot['side']) => (side === 'below' ? below : above) >= height;
  const side = previous && fits(previous.side) ? previous.side : below >= above ? 'below' : 'above';
  if (!fits(side)) return null;
  const top = Math.max(min, Math.min(max - height, side === 'below' ? box.bottom + CARD_GAP : box.top - CARD_GAP - height));
  return previous?.side === side && Math.abs(previous.top - top) <= STILL ? previous : { side, top };
}

/**
 * Follows the target of a step every frame, because it can mount late, scroll or slide. It gives the
 * hole of a spotlight step and the place of the card. A touch or key press on the bright target calls
 * `onPress` and still reaches the game.
 */
export function useSpotlight(step: TutorialStepId | null, guideRef: RefObject<HTMLElement | null>, onPress: () => void) {
  const [spot, setSpot] = useState<{ step: TutorialStepId; hole: Hole | null; card: CardSpot | null } | null>(null);
  const active = step && ANCHORED_STEPS.has(step) ? step : null;

  useEffect(() => {
    if (!active) return undefined;
    const bright = SPOTLIGHT_STEPS.has(active);
    let target: Element | undefined;
    let card: CardSpot | null = null;
    let last = '';
    let frame = 0;
    const follow = () => {
      const found = (STEP_TARGETS[active] ?? []).flatMap(selector => Array.from(document.querySelectorAll(selector)));
      // A spotlight has one target, the first in reach. The board step needs all of its cards.
      target = bright ? found.find(isReachable) : undefined;
      const shown = bright ? (target ? [target] : []) : found.every(isReachable) ? found : [];
      const guide = guideRef.current?.dataset.tutorialStep === active ? guideRef.current : null;
      const box = guide && shown.length
        ? boxAround(shown, guide.getBoundingClientRect(), STEP_TAP_ROOM[active] ?? 0)
        : null;
      card = guide && box ? placeCard(box, guide, card) : null;
      const hole = bright ? box : null;
      const next = JSON.stringify([hole, card]);
      if (next !== last) {
        last = next;
        setSpot({ step: active, hole, card });
      }
      frame = requestAnimationFrame(follow);
    };
    const press = (event: Event) => {
      // The button around the target counts too: the pull tab sits inside the top bar button.
      if ((target?.closest('button') ?? target)?.contains(event.target as Node)) onPress();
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

  const current = spot && spot.step === active ? spot : null;
  return { hole: current?.hole ?? null, card: current?.card ?? null };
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
