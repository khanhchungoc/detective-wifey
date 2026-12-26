import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appTransition, handoffLift, transition } from './transition';

const box = (x: number, y: number, width: number, height: number) => ({ getBoundingClientRect: () => ({ x, y, width, height }) });

function stubPhone({ measured = true } = {}) {
  const animations: { frames: Keyframe[]; startTime?: number; finish: () => void }[] = [];
  const animate = vi.fn((frames: Keyframe[]) => {
    let finish = () => {};
    const finished = new Promise<void>(resolve => { finish = resolve; });
    const animation = { frames, cancel: vi.fn(), finished, finish };
    animations.push(animation);
    return animation;
  });
  const ghost = { style: {}, setAttribute: vi.fn(), animate, remove: vi.fn() };
  const icon = { ...box(20, 180, 60, 60), style: { visibility: '' }, cloneNode: () => ghost };
  const layer = { ...box(0, 0, measured ? 390 : 0, 844), appendChild: vi.fn() };
  const surface = { dataset: {} as Record<string, string>, parentElement: layer, animate };
  const startViewTransition = vi.fn((commit: () => void) => {
    commit();
    return { skipTransition: vi.fn(), ready: Promise.resolve(), finished: Promise.resolve() };
  });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '.5s' }));
  vi.stubGlobal('document', {
    timeline: { currentTime: 1234 },
    documentElement: { dataset: {}, style: { setProperty: vi.fn(), removeProperty: vi.fn() } },
    querySelector: (selector: string) => selector === '[data-app-surface]' ? surface : null,
    querySelectorAll: (selector: string) => selector === '[data-launch-app]'
      ? [{ dataset: { launchApp: 'photos' }, querySelector: (part: string) => part === '.phone-app-icon' ? icon : null }] : [],
    startViewTransition,
  });
  return { animations, ghost, icon, surface, startViewTransition };
}

describe('live app close', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(async () => {
    // Finish any close that a test left running, because the module keeps it.
    transition('fade', () => {});
    await Promise.resolve();
    await Promise.resolve();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('moves the real card at once from the finger pose, and switches to home only behind the icon', () => {
    const phone = stubPhone();
    const goHome = vi.fn();
    const restore = vi.fn();
    handoffLift({ x: 4, y: -120, scale: 0.75, vx: 0, vy: -1500 }, restore, () => appTransition('close', 'photos', goHome));
    expect(phone.startViewTransition).not.toHaveBeenCalled();
    expect(phone.animations[0].frames[0].transform).toBe('translate3d(4px, -120px, 0) scale(0.75, 0.75)');
    expect(phone.animations.map(animation => animation.startTime)).toEqual([1234, 1234, 1234, 1234]);
    expect(phone.icon.style.visibility).toBe('hidden');
    expect(goHome).not.toHaveBeenCalled();
    expect(restore).not.toHaveBeenCalled();
    vi.advanceTimersByTime(211);
    expect(goHome).toHaveBeenCalledOnce();
    expect(restore).toHaveBeenCalledOnce();
    expect(phone.surface.dataset.closing).toBeUndefined();
  });

  it('blends the flying copy into the real icon instead of swapping them in one frame', async () => {
    const phone = stubPhone();
    appTransition('close', 'photos', () => {});
    phone.animations[2].finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(phone.icon.style.visibility).toBe('');
    expect(phone.ghost.remove).not.toHaveBeenCalled();
    const blend = phone.animations[4];
    expect(blend.frames).toEqual([{ opacity: 1 }, { opacity: 0 }]);
    blend.finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(phone.ghost.remove).toHaveBeenCalledOnce();
  });

  it('ignores a second close, and finishes the first before another action runs', async () => {
    const phone = stubPhone();
    const order: string[] = [];
    appTransition('close', 'photos', () => order.push('home'));
    appTransition('close', 'photos', () => order.push('home again'));
    expect(order).toEqual([]);
    transition('open', () => order.push('open'));
    expect(order).toEqual(['home']);
    expect(phone.ghost.remove).toHaveBeenCalledOnce();
    expect(phone.icon.style.visibility).toBe('');
    await Promise.resolve();
    vi.advanceTimersByTime(1000);
    expect(order).toEqual(['home', 'open']);
  });

  it('still closes when the card cannot be measured', async () => {
    const phone = stubPhone({ measured: false });
    const restore = vi.fn();
    const goHome = vi.fn();
    handoffLift({ x: 0, y: -80, scale: 0.8 }, restore, () => appTransition('close', 'photos', goHome));
    await Promise.resolve();
    expect(phone.animations).toHaveLength(0);
    expect(restore).toHaveBeenCalledOnce();
    expect(goHome).toHaveBeenCalledOnce();
  });
});
