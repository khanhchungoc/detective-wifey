import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ComponentProps, PointerEvent, ReactElement } from 'react';
import { NotebookTab } from './NotebookTab';

vi.mock('react', async importOriginal => ({
  ...await importOriginal<typeof import('react')>(),
  useRef: (current: unknown) => ({ current }),
  useState: (initial: unknown) => [initial, vi.fn()],
  useLayoutEffect: () => undefined,
}));

describe('evidence board overlay trigger button', () => {
  beforeEach(() => {
    stored = new Map();
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: true }),
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => { stored.set(key, value); },
      },
    });
    vi.stubGlobal('getComputedStyle', () => ({ transform: 'none' }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const KEY = 'detective:v2:notebook_tab_position';
  let stored = new Map<string, string>();

  function setup(overrides: Partial<ComponentProps<typeof NotebookTab>> = {}) {
    const onOpen = vi.fn();
    const tab = NotebookTab({ open: false, onOpen, ...overrides }) as ReactElement<ComponentProps<'div'>>;
    const [opener] = [tab.props.children].flat() as ReactElement<ComponentProps<'button'>>[];
    const host = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }), offsetWidth: 390, offsetHeight: 844, clientLeft: 0, clientTop: 0 };
    const button = { offsetParent: host, getBoundingClientRect: () => ({ left: 344, top: 700 }), querySelector: () => null, closest: () => null, setPointerCapture: vi.fn(), style: {}, dataset: {} };
    const event = (x: number, y: number, type = 'pointerup', timeStamp?: number) => ({
      currentTarget: button, target: button, clientX: x, clientY: y, pointerId: 1, button: 0, isPrimary: true,
      timeStamp: timeStamp ?? (type === 'pointerdown' ? 0 : 50), type, detail: 1, stopPropagation: vi.fn(),
    });
    const down = () => tab.props.onPointerDown?.(event(300, 720, 'pointerdown') as unknown as PointerEvent<HTMLDivElement>);
    const move = (x: number, y: number, timeStamp = 30) => {
      tab.props.onPointerMove?.(event(x, y, 'pointermove', timeStamp) as unknown as PointerEvent<HTMLDivElement>);
    };
    const release = (x: number, y: number, cancel = false) => {
      const releaseEvent = event(x, y, cancel ? 'pointercancel' : 'pointerup') as unknown as PointerEvent<HTMLDivElement>;
      if (cancel) tab.props.onPointerCancel?.(releaseEvent); else tab.props.onPointerUp?.(releaseEvent);
      // The block captures the click first and drops the one that follows a drag.
      let dropped = false;
      const click = { ...releaseEvent, preventDefault: vi.fn(), stopPropagation: () => { dropped = true; } } as unknown as React.MouseEvent<HTMLDivElement>;
      tab.props.onClickCapture?.(click);
      if (!dropped) opener.props.onClick?.(click as unknown as React.MouseEvent<HTMLButtonElement>);
    };
    const press = (key: string) => tab.props.onKeyDown?.({
      key, currentTarget: button, preventDefault: vi.fn(), stopPropagation: vi.fn(),
    } as unknown as React.KeyboardEvent<HTMLDivElement>);
    return { onOpen, button, down, move, release, press };
  }

  it('opens on a short tap', () => {
    const tab = setup();
    tab.down();
    tab.release(301, 721);
    expect(tab.onOpen).toHaveBeenCalledOnce();
  });

  it('suppresses click and docks on right edge after dragging vertically', () => {
    const tab = setup();
    tab.down();
    tab.move(300, 620, 40);
    tab.release(300, 620);
    expect(tab.onOpen).not.toHaveBeenCalled();
    expect(tab.button.dataset).toMatchObject({ edge: 'right', floating: 'false' });
    expect((tab.button.style as { transform?: string }).transform).toMatch(/^translate3d\(344px, /);
  });

  it('suppresses cancelled gestures and permits a fresh tap afterward', () => {
    const tab = setup();
    tab.down();
    tab.release(300, 720, true);
    expect(tab.onOpen).not.toHaveBeenCalled();
    tab.down();
    tab.release(300, 720);
    expect(tab.onOpen).toHaveBeenCalledOnce();
  });

  it('hides and disables pointer events when open or hidden is true', () => {
    for (const props of [{ open: true, hidden: false }, { open: false, hidden: true }]) {
      const tab = NotebookTab({ ...props, onOpen: vi.fn() }) as ReactElement<ComponentProps<'div'>>;
      const [opener] = [tab.props.children].flat() as ReactElement<ComponentProps<'button'>>[];
      expect(tab.props.style?.opacity).toBe(0);
      expect(tab.props.style?.pointerEvents).toBe('none');
      expect(tab.props.inert).toBe(true);
      expect(opener.props['aria-hidden']).toBe(true);
      expect(opener.props.tabIndex).toBe(-1);
    }
  });

  it('moves with arrow keys, saves the spot and clamps it to the travel range', () => {
    stored.set(KEY, '0.05');
    const tab = setup();
    tab.press('ArrowUp');
    expect(stored.get(KEY)).toBe('0');
    tab.press('ArrowUp');
    expect(stored.get(KEY)).toBe('0');
    tab.press('ArrowDown');
    expect(stored.get(KEY)).toBe('0.1');
  });

  it('clamps a corrupt saved position and saves where a drag ends', () => {
    stored.set(KEY, '7');
    const high = setup();
    high.press('ArrowDown');
    expect(stored.get(KEY)).toBe('1');

    const dragged = setup();
    dragged.down();
    dragged.move(300, -900, 40);
    dragged.release(300, -900);
    expect(stored.get(KEY)).toBe('0');
    expect((dragged.button.style as { transform?: string }).transform).toBe('translate3d(344px, 67px, 0)');
  });

  it('renders compact edge-docked icon tab with badge count and accessible case label', () => {
    const html = renderToStaticMarkup(<NotebookTab open={false} evidenceCount={8} caseNumber={1} onOpen={vi.fn()} />);
    expect(html).toContain('data-evidence-badge');
    expect(html).toContain('>8<');
    expect(html).toContain('Vụ án 01');
    expect(html).toContain('rounded-r-none');
    expect(html).toContain('bg-game-crimson-deep');
  });
});
