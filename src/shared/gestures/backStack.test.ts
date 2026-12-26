import { describe, expect, it, vi } from 'vitest';
import { pushBackLayer, runTopBackLayer } from './backStack';

describe('Back button layers', () => {
  it('closes only the last opened visible layer', () => {
    const app = vi.fn();
    const popup = vi.fn();
    const removeApp = pushBackLayer({ isVisible: () => true, run: app });
    const removePopup = pushBackLayer({ isVisible: () => true, run: popup });
    expect(runTopBackLayer()).toBe(true);
    expect(popup).toHaveBeenCalledOnce();
    expect(app).not.toHaveBeenCalled();
    removePopup();
    runTopBackLayer();
    expect(app).toHaveBeenCalledOnce();
    removeApp();
    expect(runTopBackLayer()).toBe(false);
  });

  it('skips layers of hidden apps and keeps their order for when they return', () => {
    let visible = false;
    const thread = vi.fn();
    const viewer = vi.fn();
    const removers = [
      pushBackLayer({ isVisible: () => visible, run: thread }),
      pushBackLayer({ isVisible: () => visible, run: viewer }),
    ];
    expect(runTopBackLayer()).toBe(false);
    visible = true;
    runTopBackLayer();
    expect(viewer).toHaveBeenCalledOnce();
    expect(thread).not.toHaveBeenCalled();
    removers.forEach(remove => remove());
  });
});
