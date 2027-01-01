import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frameClueCluster, watchOpeningBeat, OPENING_BEAT_MS } from './openingBeat';
import type { PlacedNode } from '../../types';

let report: (ratio: number) => void;

function fakeBoard() {
  let listener: ((event: PointerEvent) => void) | undefined;
  const board = {
    addEventListener: (_type: string, fn: (event: PointerEvent) => void) => { listener = fn; },
    removeEventListener: () => { listener = undefined; },
    getBoundingClientRect: () => ({ left: 0 }),
  } as unknown as HTMLElement;
  const press = (clientX = 200, onClose = false) =>
    listener?.({ clientX, target: { closest: () => (onClose ? {} : null) } } as unknown as PointerEvent);
  return { board, press };
}

function start(delayMs = OPENING_BEAT_MS) {
  const { board, press } = fakeBoard();
  const onFly = vi.fn();
  const onCancel = vi.fn();
  const stop = watchOpeningBeat(board, delayMs, onFly, onCancel);
  return { press, onFly, onCancel, stop };
}

describe('notebook opening beat', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: (entries: { intersectionRatio: number }[]) => void) {
        report = ratio => callback([{ intersectionRatio: ratio }]);
      }
      observe() {}
      disconnect() { report = () => {}; }
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('waits until the board is on screen, then flies once', () => {
    const beat = start();
    vi.advanceTimersByTime(5000);
    expect(beat.onFly).not.toHaveBeenCalled();
    report(1);
    vi.advanceTimersByTime(OPENING_BEAT_MS - 1);
    expect(beat.onFly).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    report(1);
    vi.advanceTimersByTime(5000);
    expect(beat.onFly).toHaveBeenCalledOnce();
  });

  it('restarts the beat when the board is hidden before it ends', () => {
    const beat = start();
    report(1);
    vi.advanceTimersByTime(300);
    report(0);
    vi.advanceTimersByTime(5000);
    expect(beat.onFly).not.toHaveBeenCalled();
    report(1);
    vi.advanceTimersByTime(OPENING_BEAT_MS);
    expect(beat.onFly).toHaveBeenCalledOnce();
  });

  it('cancels on a pointer during the beat, but not on close or swipe-back', () => {
    const beat = start();
    report(1);
    beat.press(200, true);
    beat.press(10);
    expect(beat.onCancel).not.toHaveBeenCalled();
    beat.press();
    vi.advanceTimersByTime(5000);
    expect(beat.onCancel).toHaveBeenCalledOnce();
    expect(beat.onFly).not.toHaveBeenCalled();
  });

  it('clears the timer on cleanup', () => {
    const beat = start();
    report(1);
    beat.stop();
    vi.advanceTimersByTime(5000);
    expect(beat.onFly).not.toHaveBeenCalled();
  });

  it('starts a cluster that is too tall under the top pill', () => {
    const nodes = [{ nodeId: 'a', x: 0, y: 100 }, { nodeId: 'b', x: 0, y: 900 }] as PlacedNode[];
    const view = frameClueCluster(nodes, () => ({ width: 200, height: 100 }), { width: 390, height: 664 });
    expect((100 - view.y) * view.zoom + 664 / 2).toBeCloseTo(120);
  });

  it('frames the cluster centre at a readable zoom', () => {
    const at = (nodeId: string, x: number, y: number) => ({ nodeId, x, y }) as PlacedNode;
    const size = () => ({ width: 200, height: 100 });
    const board = { width: 390, height: 844 };
    expect(frameClueCluster([at('a', 100, 100)], size, board)).toEqual({ x: 200, y: 145, zoom: 1 });
    const wide = frameClueCluster([at('a', 0, 0), at('b', 800, 300)], size, board);
    expect(wide).toMatchObject({ x: 500, zoom: 0.92 });
    expect(wide.y).toBeCloseTo(200 - 5 / 0.92);
  });
});
