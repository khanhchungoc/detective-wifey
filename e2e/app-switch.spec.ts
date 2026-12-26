import { expect, test, type Page } from '@playwright/test';
import { launchApp, startCleanPhone, swipeUpHome } from './helpers/phone';

// Reduced motion skips the view-transition fly-out, which is exactly what this spec observes.
test.use({ reducedMotion: 'no-preference' });

type BoxSample = { cx: number; cy: number; sw: number; sh: number };
type FrameSample = { app: BoxSample; icon: BoxSample };
type SampleWindow = Window & { __closeSamples?: FrameSample[] };

async function boxOf(page: Page, selector: string): Promise<{ cx: number; cy: number; width: number; height: number }> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} has no bounding box`);
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2, width: box.width, height: box.height };
}

async function startCloseSampler(page: Page): Promise<void> {
  // Each ::view-transition-group keeps the browser's UA snapshot-containing-block transform;
  // ::view-transition-image-pair carries the relative sling translation and scale inside it.
  await page.evaluate(() => {
    const w = window as SampleWindow;
    w.__closeSamples = [];
    const parseMatrix = (t: string): number[] => {
      const m = /^matrix\(([^)]+)\)$/.exec(t);
      return m ? m[1].split(',').map(Number) : [1, 0, 0, 1, 0, 0];
    };
    const parseTranslate = (t: string): [number, number] => {
      if (!t || t === 'none') return [0, 0];
      const parts = t.split(' ').map(parseFloat);
      return [parts[0] || 0, parts[1] || 0];
    };
    const readBox = (name: string): BoxSample | null => {
      const g = getComputedStyle(document.documentElement, `::view-transition-group(${name})`);
      const p = getComputedStyle(document.documentElement, `::view-transition-image-pair(${name})`);
      const width = parseFloat(g.width);
      const height = parseFloat(g.height);
      if (!(width > 0 && height > 0)) return null;
      const gm = parseMatrix(g.transform);
      const pm = parseMatrix(p.transform);
      const [ptx, pty] = parseTranslate(p.translate);
      const cx = width / 2 + gm[4] + (ptx + pm[4]) * gm[0];
      const cy = height / 2 + gm[5] + (pty + pm[5]) * gm[3];
      return { cx, cy, sw: width * gm[0] * pm[0], sh: height * gm[3] * pm[3] };
    };
    const tick = (): void => {
      if (document.documentElement.dataset.motion === 'close') {
        const app = readBox('phone-app');
        const icon = readBox('phone-app-icon');
        if (app && icon) w.__closeSamples?.push({ app, icon });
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
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.motion ?? '')).toBe('');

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
    expect(Math.min(...samples.map(s => s.app.cy))).toBeLessThan(samples[0].app.cy - 10);

    // A finished flight must not stay attached, or it would distort the next opening.
    expect(await page.evaluate(() => document.getAnimations()
      .filter(a => (a.effect as KeyframeEffect).pseudoElement?.includes('phone-app')).length)).toBe(0);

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
