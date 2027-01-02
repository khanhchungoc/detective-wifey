import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isFloatingDrag } from './floatingControlPosition';
import {
  ControlCenter,
  isControlSwipe,
  isNotificationHintSeen,
  setNotificationHintSeen,
  NOTIFICATION_HINT_KEY,
} from './ControlCenter';

describe('system control gesture ownership', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => store.set(key, String(val)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
      length: 0,
      key: () => null,
    };
    vi.stubGlobal('localStorage', mockStorage);
    if (typeof window !== 'undefined') {
      window.localStorage = mockStorage as unknown as Storage;
    }
  });

  it('keeps short notebook taps distinct from dragging in every direction', () => {
    expect(isFloatingDrag(2, 3)).toBe(false);
    expect(isFloatingDrag(-38, 5)).toBe(true);
    expect(isFloatingDrag(-4, 38)).toBe(true);
    expect(isFloatingDrag(-10, -28)).toBe(true);
    expect(isFloatingDrag(38, 0)).toBe(true);
  });

  it('requires dominant vertical travel and the correct direction for Control Center', () => {
    expect(isControlSwipe(4, 60, 'down')).toBe(true);
    expect(isControlSwipe(4, -60, 'up')).toBe(true);
    expect(isControlSwipe(4, -60, 'down')).toBe(false);
    expect(isControlSwipe(60, 60, 'down')).toBe(false);
    expect(isControlSwipe(0, 20, 'down')).toBe(false);
  });

  it('persists notification hint seen state in localStorage', () => {
    expect(isNotificationHintSeen()).toBe(false);
    setNotificationHintSeen();
    expect(isNotificationHintSeen()).toBe(true);
    expect(store.get(NOTIFICATION_HINT_KEY)).toBe('true');
  });

  it('shows the arrow on the home screen until the menu was opened once, and keeps the touch area', () => {
    const initialHtml = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(initialHtml).toContain('data-notification-swipe-hint');
    expect(initialHtml).toContain('swipe-hint-dip');

    const inAppHtml = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        showHint={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(inAppHtml).not.toContain('data-notification-swipe-hint');
    expect(inAppHtml).toContain('data-control-center-trigger');

    setNotificationHintSeen();

    const subsequentHtml = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(subsequentHtml).not.toContain('data-notification-swipe-hint');
    expect(subsequentHtml).toContain('data-control-center-trigger');
  });

  it('uses a translucent glassmorphic backdrop blur on the overlay', () => {
    const html = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(html).toContain('glass-scrim');
    expect(html).toContain('glass-subtle');
  });

  it('renders status bar trigger covering system bar height and meeting touch target minimums', () => {
    const html = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(html).toContain('data-control-center-trigger');
    expect(html).toContain('h-[var(--phone-system-top,59px)]');
    expect(html).toContain('min-h-[44px]');
  });

  it('renders stationary blur backdrop and sliding panel when controlled open is true', () => {
    const html = renderToStaticMarkup(
      <ControlCenter
        open={true}
        disabled={false}
        isFullscreen={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('transition-opacity');
    expect(html).toContain('transition-transform');
    expect(html).toContain('translate-y-0');
    expect(html).toContain('Trung tâm điều khiển');
  });

  it('shows the pull handle when the status bar is hidden', () => {
    const html = renderToStaticMarkup(
      <ControlCenter
        disabled={false}
        isFullscreen={false}
        showStatusBar={false}
        onToggleFullscreen={() => {}}
        onGoHome={() => {}}
        onOpenLevels={() => {}}
        onOpenChange={() => {}}
      />
    );
    expect(html).toContain('data-notification-swipe-hint');
  });

  it('groups the buttons in two titled sections', () => {
    const html = renderToStaticMarkup(
      <ControlCenter open disabled={false} isFullscreen={false} onToggleFullscreen={() => {}}
        onToggleMute={() => {}} onGoHome={() => {}} onOpenLevels={() => {}} onOpenBriefing={() => {}}
        onRestartLevel={() => {}} onLockPhone={() => {}} onOpenChange={() => {}} />
    );
    const groups = html.split('role="group"').slice(1);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toContain('>Điện thoại</h3>');
    for (const label of ['Khóa màn hình', 'Toàn màn hình', 'Tắt tiếng']) expect(groups[0]).toContain(label);
    expect(groups[1]).toContain('>Trò chơi</h3>');
    for (const label of ['Hồ sơ vụ án', 'Chọn màn chơi', 'Chơi lại', 'Về màn tiêu đề']) expect(groups[1]).toContain(label);
    const ids = [...html.matchAll(/data-cc-action="(\d+)"/g)].map(match => match[1]);
    expect(new Set(ids).size).toBe(7);
  });

  it('has no lock button without a lock handler', () => {
    const html = renderToStaticMarkup(
      <ControlCenter open disabled={false} isFullscreen={false} onToggleFullscreen={() => {}}
        onGoHome={() => {}} onOpenLevels={() => {}} onOpenChange={() => {}} />
    );
    expect(html).not.toContain('Khóa màn hình');
  });
});
