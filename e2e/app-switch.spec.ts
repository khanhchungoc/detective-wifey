import { expect, test, type Page } from '@playwright/test';
import { launchApp, startCleanPhone, swipeUpHome } from './helpers/phone';

// Reduced motion skips the view-transition fly-out, which is exactly what this spec observes.
test.use({ reducedMotion: 'no-preference' });

type BoxSample = { cx: number; cy: number; sw: number; sh: number };
type FrameSample = { app: BoxSample; icon: BoxSample };
type SampleWindow = Window & { __closeSamples?: FrameSample[]; __released?: { at: number; pose: BoxSample }; __movedAt?: number };

async function boxOf(page: Page, selector: string): Promise<{ cx: number; cy: number; width: number; height: number }> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} has no bounding box`);
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2, width: box.width, height: box.height };
}

async function startCloseSampler(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as SampleWindow;
    w.__closeSamples = [];
    const readBox = (element: Element): BoxSample => {
      const r = element.getBoundingClientRect();
      return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, sw: r.width, sh: r.height };
    };
    const surface = document.querySelector<HTMLElement>('[data-app-surface]')!;
    addEventListener('touchend', () => { w.__released = { at: document.timeline.currentTime as number, pose: readBox(surface) }; }, true);
    const tick = (now: number): void => {
      const ghost = document.querySelector('[data-close-ghost]');
      if (ghost) {
        const icon = readBox(ghost);
        if (w.__released && icon.sw < w.__released.pose.sw - 1) w.__movedAt ??= now;
        w.__closeSamples?.push({ app: surface.dataset.closing === undefined ? icon : readBox(surface), icon });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

test.describe('App switch animation', () => {
  test('swipe-up close flies the Zola card and icon locked together onto the dock icon', async ({ page }) => {
    const errors = await startCleanPhone(page);
    const iconSelector = '[data-launch-app="internet-messaging"] .phone-app-icon';
    await launchApp(page, 'internet-messaging');

    await startCloseSampler(page);
    await swipeUpHome(page);
    await expect(page.locator('[data-app-surface]')).toBeHidden();
    await expect(page.locator(iconSelector).first()).toBeVisible();
    await expect(page.locator('[data-close-ghost]')).toHaveCount(0);

    const samples = await page.evaluate(() => (window as SampleWindow).__closeSamples ?? []);
    expect(samples.length, 'close animation produced snapshot frames').toBeGreaterThan(2);

    // Card and travelling icon stay locked together on every frame.
    const maxCenterDrift = Math.max(...samples.map(s => Math.hypot(s.app.cx - s.icon.cx, s.app.cy - s.icon.cy)));
    const maxSizeDrift = Math.max(...samples.map(s => Math.hypot(s.app.sw - s.icon.sw, s.app.sh - s.icon.sh)));
    expect(maxCenterDrift).toBeLessThan(4);
    expect(maxSizeDrift).toBeLessThan(4);

    // Final animation frame lands on the real icon position and size with no jump.
    const icon = await boxOf(page, iconSelector);
    const last = samples[samples.length - 1];
    expect(Math.hypot(last.app.cx - icon.cx, last.app.cy - icon.cy)).toBeLessThan(12);
    expect(Math.hypot(last.icon.cx - icon.cx, last.icon.cy - icon.cy)).toBeLessThan(12);
    expect(Math.abs(last.app.sw - icon.width)).toBeLessThan(16);
    expect(Math.abs(last.app.sh - icon.height)).toBeLessThan(16);

    // The throw: the card rises above the release point before it falls to the dock.
    const released = await page.evaluate(() => (window as SampleWindow).__released!);
    expect(Math.min(...samples.map(s => s.app.cy))).toBeLessThan(released.pose.cy - 10);

    // The card leaves with the finger. A wait here looks like a hesitation.
    const wait = await page.evaluate(() => (window as SampleWindow).__movedAt!) - released.at;
    expect(wait).toBeLessThan(70);

    expect(errors).toEqual([]);
  });

  test('the system bars take the home colors while the app card is lifted, and the app colors if it goes back', async ({ page }) => {
    const errors = await startCleanPhone(page);
    const topColor = () => page.evaluate(() => document.querySelector('meta[name="theme-color"]')?.getAttribute('content'));
    const homeColor = await topColor();
    await launchApp(page, 'internet-messaging');
    await expect.poll(topColor).not.toBe(homeColor);
    const appColor = await topColor();

    const { width, height } = page.viewportSize()!;
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: width / 2, y }] });
    await touch('touchStart', height - 14);
    for (const up of [20, 60, 100]) await touch('touchMove', height - 14 - up);
    await expect.poll(topColor).toBe(homeColor);
    await touch('touchMove', height - 20);
    await touch('touchEnd');
    await expect.poll(topColor).toBe(appColor);

    await swipeUpHome(page);
    await expect.poll(topColor).toBe(homeColor);
    await expect(page.locator('[data-app-surface]')).toBeHidden();
    await expect(page.locator('[data-app-leaving]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('opening an app transitions corners from rounded to pointy', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await page.evaluate(() => {
      const w = window as Window & { __openCorners?: number[] };
      w.__openCorners = [];
      const tick = (): void => {
        if (document.documentElement.dataset.motion === 'open') {
          const g = getComputedStyle(document.documentElement, '::view-transition-group(phone-app)');
          if (parseFloat(g.width) > 0) {
            const cs = getComputedStyle(document.documentElement, '::view-transition-new(phone-app)');
            const r = parseFloat(cs.borderTopLeftRadius);
            if (!Number.isNaN(r)) w.__openCorners?.push(r);
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    await launchApp(page, 'internet-messaging');
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.motion ?? '')).toBe('');

    const corners = await page.evaluate(() => (window as Window & { __openCorners?: number[] }).__openCorners ?? []);
    expect(corners.length, 'open animation produced corner samples').toBeGreaterThan(2);
    expect(corners[0]).toBeGreaterThan(10);
    expect(corners[corners.length - 1]).toBeLessThan(2);
    expect(errors).toEqual([]);
  });
});
