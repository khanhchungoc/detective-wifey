import type { ComponentProps, PointerEvent, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { stateSlots, cleanups } = vi.hoisted(() => ({
  stateSlots: [] as unknown[],
  cleanups: [] as Array<() => void>,
}));

vi.mock('react', async importOriginal => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    memo: <T,>(component: T) => component,
    useMemo: <T,>(factory: () => T) => factory(),
    useRef: (current: unknown) => ({ current }),
    useLayoutEffect: () => undefined,
    useEffect: (effect: () => (() => void) | void) => {
      const cleanup = effect();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    },
    useState: (initial: unknown) => {
      const idx = stateSlots.length;
      stateSlots.push(typeof initial === 'function' ? (initial as () => unknown)() : initial);
      const setState = (next: unknown) => {
        stateSlots[idx] = typeof next === 'function'
          ? (next as (prev: unknown) => unknown)(stateSlots[idx])
          : next;
      };
      return [stateSlots[idx], setState];
    },
  };
});

import { CorkboardCanvas } from './CorkboardCanvas';
import type { PlacedNode } from '../types';

function findCardElement(node: unknown, nodeId: string): ReactElement<ComponentProps<'div'>> | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const match = findCardElement(child, nodeId);
      if (match) return match;
    }
    return null;
  }
  const el = node as ReactElement<Record<string, unknown>>;
  if (typeof el.type === 'function') {
    return findCardElement((el.type as (props: Record<string, unknown>) => unknown)(el.props), nodeId);
  }
  if (el.props?.['data-node-id'] === nodeId) {
    return el as unknown as ReactElement<ComponentProps<'div'>>;
  }
  if (el.props?.children) {
    return findCardElement(el.props.children, nodeId);
  }
  return null;
}

function makePointerEvent(
  x: number,
  y: number,
  cardEl: HTMLElement,
  overrides: Partial<{ pointerId: number; pointerType: string; button: number; buttons: number }> = {},
) {
  return {
    pointerId: overrides.pointerId ?? 1,
    pointerType: overrides.pointerType ?? 'mouse',
    button: overrides.button ?? 0,
    buttons: overrides.buttons ?? 1,
    clientX: x,
    clientY: y,
    target: cardEl,
    currentTarget: cardEl,
    stopPropagation: vi.fn(),
  } as unknown as PointerEvent<HTMLDivElement>;
}

describe('CorkboardCanvas card double-click & drag ownership', () => {
  const baseNode: PlacedNode = {
    nodeId: 'node_01',
    type: 'record_clue',
    label: 'Hóa đơn',
    x: 400,
    y: 300,
  };

  beforeEach(() => {
    stateSlots.length = 0;
    cleanups.length = 0;
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mountCard(overrides: Partial<ComponentProps<typeof CorkboardCanvas>> = {}) {
    const onMoveNode = vi.fn();
    const onSelectNode = vi.fn();
    const onSelectCard = vi.fn();
    const tree = CorkboardCanvas({
      viewport: { x: 900, y: 600, zoom: 1.0 },
      mode: 'focus',
      placedNodes: [baseNode],
      edges: [],
      activePairing: { sourceNodeId: null },
      unmaskedSuspectIds: [],
      selectedEdgeId: null,
      onSelectNode,
      onSelectCard,
      onMoveNode,
      onSelectEdge: vi.fn(),
      onNavigateToSource: vi.fn(),
      ...overrides,
    });
    const card = findCardElement(tree, 'node_01');
    if (!card) throw new Error('Card element not found');
    const cardDom = {
      style: { transform: '', willChange: '' },
      closest: () => null,
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
    } as unknown as HTMLElement;
    return { card, cardDom, onMoveNode, onSelectNode, onSelectCard };
  }

  it('cancels card drag on lostpointercapture or unpressed mouse hover after double-click intercepts pointerup', () => {
    const { card, cardDom, onMoveNode, onSelectNode } = mountCard();

    // Second click of a double-click starts pointerdown, then pointerup is stopped in capture phase
    card.props.onPointerDown?.(makePointerEvent(200, 300, cardDom, { pointerId: 1, buttons: 1 }));
    card.props.onPointerMove?.(makePointerEvent(240, 330, cardDom, { pointerId: 1, buttons: 1 }));
    expect(stateSlots[0]).toBe('node_01');

    // Browser releases pointer capture -> lostpointercapture resets drag without moving or selecting
    card.props.onLostPointerCapture?.(makePointerEvent(200, 300, cardDom, { pointerId: 1, buttons: 0 }));
    expect(stateSlots[0]).toBeNull();
    expect(onMoveNode).not.toHaveBeenCalled();
    expect(onSelectNode).not.toHaveBeenCalled();

    // Subsequent mouse hover over the card (buttons: 0) must not move the card
    card.props.onPointerMove?.(makePointerEvent(350, 420, cardDom, { pointerId: 1, buttons: 0 }));
    expect(cardDom.style.transform).toMatch(/^rotate\(/);
    expect(onMoveNode).not.toHaveBeenCalled();
  });

  it('cancels an orphaned mouse drag on pointermove when primary button is not pressed even without lostpointercapture', () => {
    const { card, cardDom, onMoveNode } = mountCard();

    card.props.onPointerDown?.(makePointerEvent(200, 300, cardDom, { pointerId: 1, buttons: 1 }));
    // Simulate missed pointerup + missed lostpointercapture, then mouse hovers away with buttons: 0
    card.props.onPointerMove?.(makePointerEvent(340, 440, cardDom, { pointerId: 1, buttons: 0 }));

    expect(stateSlots[0]).toBeNull();
    expect(cardDom.style.transform).toMatch(/^rotate\(/);
    expect(onMoveNode).not.toHaveBeenCalled();
  });

  it('does not lift or restack a card for a plain tap, only once it is dragged', () => {
    const tap = mountCard();
    tap.card.props.onPointerDown?.(makePointerEvent(200, 300, tap.cardDom));
    tap.card.props.onPointerMove?.(makePointerEvent(203, 301, tap.cardDom));
    expect(stateSlots.slice(0, 2)).toEqual([null, []]);
    tap.card.props.onPointerUp?.(makePointerEvent(203, 301, tap.cardDom));
    expect(tap.onSelectNode).toHaveBeenCalledWith('node_01');

    stateSlots.length = 0;
    const drag = mountCard();
    drag.card.props.onPointerDown?.(makePointerEvent(200, 300, drag.cardDom));
    drag.card.props.onPointerMove?.(makePointerEvent(260, 360, drag.cardDom));
    expect(stateSlots.slice(0, 2)).toEqual(['node_01', ['node_01']]);
    expect(drag.cardDom.style.transform).toContain('translate3d');
  });

  it('ignores pointerdown on cards in wall mode or mid-flight camera animation', () => {
    const wall = mountCard({ mode: 'wall', viewport: { x: 900, y: 600, zoom: 0.35 } });
    wall.card.props.onPointerDown?.(makePointerEvent(200, 300, wall.cardDom));
    wall.card.props.onPointerMove?.(makePointerEvent(280, 380, wall.cardDom));
    wall.card.props.onPointerUp?.(makePointerEvent(280, 380, wall.cardDom));
    expect(wall.onMoveNode).not.toHaveBeenCalled();
    expect(wall.onSelectNode).not.toHaveBeenCalled();

    stateSlots.length = 0;
    const animating = mountCard({
      mode: 'focus',
      isAnimatingRef: { current: true },
      viewport: { x: 900, y: 600, zoom: 0.35 },
    });
    animating.card.props.onPointerDown?.(makePointerEvent(200, 300, animating.cardDom));
    animating.card.props.onPointerMove?.(makePointerEvent(260, 360, animating.cardDom));
    animating.card.props.onPointerUp?.(makePointerEvent(260, 360, animating.cardDom));
    expect(animating.onMoveNode).not.toHaveBeenCalled();
    expect(animating.onSelectNode).not.toHaveBeenCalled();
  });

  it('ignores small screen-pixel jitter even at low zoom and uses live viewportRef zoom when dragging', () => {
    const viewportRef = { current: { x: 900, y: 600, zoom: 0.5 } };
    const { card, cardDom, onMoveNode, onSelectNode } = mountCard({
      viewport: { x: 900, y: 600, zoom: 1.0 },
      viewportRef,
    });

    // 4px screen jitter (<= 6px slop) should stay a tap even though 4 / 0.5 = 8 world units
    card.props.onPointerDown?.(makePointerEvent(200, 300, cardDom));
    card.props.onPointerMove?.(makePointerEvent(204, 300, cardDom));
    expect(cardDom.style.transform).toBe('');
    card.props.onPointerUp?.(makePointerEvent(204, 300, cardDom));
    expect(onMoveNode).not.toHaveBeenCalled();
    expect(onSelectNode).toHaveBeenCalledWith('node_01');

    // Intentional 50px drag at live zoom 0.5 -> +100 world units
    card.props.onPointerDown?.(makePointerEvent(200, 300, cardDom));
    card.props.onPointerMove?.(makePointerEvent(250, 320, cardDom));
    card.props.onPointerUp?.(makePointerEvent(250, 320, cardDom));
    expect(onMoveNode).toHaveBeenCalledWith('node_01', 500, 340);
  });

  it('selects a card tapped inside the left swipe-back strip without capturing the pointer', () => {
    const { card, cardDom, onSelectNode, onMoveNode } = mountCard();
    const down = makePointerEvent(20, 300, cardDom, { pointerType: 'touch' });
    card.props.onPointerDown?.(down);
    card.props.onPointerUp?.(makePointerEvent(24, 302, cardDom, { pointerType: 'touch' }));
    expect(onSelectNode).toHaveBeenCalledWith('node_01');
    expect(onMoveNode).not.toHaveBeenCalled();
    expect(down.stopPropagation).not.toHaveBeenCalled();
    expect(cardDom.setPointerCapture).not.toHaveBeenCalled();
  });

  it('leaves a swipe-back from the left strip to the overlay', () => {
    const { card, cardDom, onSelectNode, onMoveNode } = mountCard();
    card.props.onPointerDown?.(makePointerEvent(20, 300, cardDom, { pointerType: 'touch' }));
    card.props.onPointerMove?.(makePointerEvent(120, 305, cardDom, { pointerType: 'touch' }));
    card.props.onPointerUp?.(makePointerEvent(22, 300, cardDom, { pointerType: 'touch' }));
    expect(onSelectNode).not.toHaveBeenCalled();
    expect(onMoveNode).not.toHaveBeenCalled();
  });
});
