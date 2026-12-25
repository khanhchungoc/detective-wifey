/**
 * Measures the production build on an emulated mid-range phone (4x CPU slowdown).
 * Usage: npm run build && npm run perf:measure
 * To compare with another build, add its folder: `npm run perf:measure -- path/to/old-dist`.
 * Numbers vary by computer. Compare two builds on the same computer, never across computers.
 */
import { chromium, devices } from '@playwright/test';
import { preview } from 'vite';

const CPU_SLOWDOWN = 4;
const server = await preview({ build: { outDir: process.argv[2] ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const { port } = server.httpServer.address();
const url = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);

async function openPage() {
  const context = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  await page.addInitScript(() => {
    window.perfLog = { longTasks: [], lcp: 0 };
    new PerformanceObserver(list => list.getEntries().forEach(e => window.perfLog.longTasks.push(e.duration)))
      .observe({ type: 'longtask', buffered: true });
    new PerformanceObserver(list => { window.perfLog.lcp = list.getEntries().at(-1).startTime; })
      .observe({ type: 'largest-contentful-paint', buffered: true });
  });
  return { context, page, cdp };
}

const rows = [];

/** Records frame gaps and long tasks while one interaction runs. */
async function record(page, name, action, settleMs = 700) {
  await page.evaluate(() => {
    window.perfLog.longTasks = [];
    window.perfLog.frames = [];
    window.perfLog.run = (window.perfLog.run ?? 0) + 1;
    const { run } = window.perfLog;
    let last = performance.now();
    const tick = now => {
      if (window.perfLog.run !== run) return;
      window.perfLog.frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await action();
  await page.waitForTimeout(settleMs);
  const log = await page.evaluate(() => { window.perfLog.run += 1; return window.perfLog; });
  const frames = log.frames.slice(1).sort((a, b) => a - b);
  rows.push({
    step: name,
    'p95 frame ms': Math.round(frames[Math.floor(frames.length * 0.95)] ?? 0),
    'worst frame ms': Math.round(frames.at(-1) ?? 0),
    'slow frames': `${frames.filter(ms => ms > 34).length}/${frames.length}`,
    'longest task ms': Math.round(Math.max(0, ...log.longTasks)),
    'blocked ms': Math.round(log.longTasks.reduce((sum, ms) => sum + Math.max(0, ms - 50), 0)),
  });
}

/** Spreads or closes two fingers around a point. */
async function pinch(cdp, { x, y }, from, to, steps = 25) {
  const fingers = d => [{ x: x - d, y: y - d / 2, id: 0 }, { x: x + d, y: y + d / 2, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(from) });
  for (let i = 1; i <= steps; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(from + ((to - from) * i) / steps) });
    await new Promise(resolve => setTimeout(resolve, 16));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function swipe(cdp, from, to, steps = 20) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= steps; i += 1) {
    const point = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
    await new Promise(resolve => setTimeout(resolve, 16));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

try {
  // 1. Cold start on a slow 4G connection.
  {
    const { context, page, cdp } = await openPage();
    let bytes = 0;
    cdp.on('Network.loadingFinished', event => { bytes += event.encodedDataLength; });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
    });
    await page.goto(url);
    const start = page.getByRole('button', { name: 'Bắt đầu' });
    await start.waitFor();
    const usable = await page.evaluate(() => performance.now());
    await page.waitForLoadState('networkidle');
    const log = await page.evaluate(() => window.perfLog);
    console.table([{
      'start button ms': Math.round(usable),
      'largest paint ms': Math.round(log.lcp),
      'downloaded KB': Math.round(bytes / 1024),
      'longest task ms': Math.round(Math.max(0, ...log.longTasks)),
    }]);
    await context.close();
  }

  // 2. Interactions, without network limits.
  const { context, page, cdp } = await openPage();
  // Level 2 is unlocked, because its confrontation has voice clips.
  await page.addInitScript(() => localStorage.setItem('detective:v2:jealous_wife:progress', JSON.stringify({
    schemaVersion: 2, unlockedHusbandId: 'husband_01', unlockedLevel: 2,
    bestStarRatings: { case_01: 3 }, earnedWifeTitles: [], audioMutePreference: false,
  })));
  await page.goto(url);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await record(page, 'open case folder', () => page.locator('[data-husband-id="husband_01"]').click());
  await record(page, 'flip to level', () => page.locator('[data-level-tab="case_02"]').click());
  await page.locator('[data-case-id="case_02"]').click();
  const skip = page.getByRole('button', { name: 'Bỏ qua' });
  const openPhone = page.getByRole('button', { name: /Bắt đầu điều tra/ });
  for (let i = 0; i < 20 && !(await openPhone.isVisible()); i += 1) {
    if (await skip.isVisible()) await skip.click().catch(() => {});
    await page.waitForTimeout(200);
  }
  await openPhone.click();
  await page.locator('[data-phone-lockscreen]').waitFor();
  await page.waitForTimeout(1200);
  const { width, height } = page.viewportSize();
  const x = width / 2;
  await record(page, 'unlock swipe', () => swipe(cdp, { x, y: height - 20 }, { x, y: height - 340 }));
  await page.waitForTimeout(500);
  const appOnScreen = page.locator('[data-app-instance]:not([hidden])');
  const evidence = appOnScreen.locator('[data-evidence-target="true"]');
  const center = { x, y: height / 2 };
  // Gestures inside an app, measured before the player returns home.
  const insideApp = {
    'internet-messaging': async () => {
      await record(page, 'open chat', () => evidence.first().click());
      await record(page, 'swipe back from chat', () => swipe(cdp, { x: 20, y: center.y }, { x: 260, y: center.y }));
    },
    photos: async () => {
      await record(page, 'open photo', () => evidence.first().click());
      await record(page, 'zoom photo', () => pinch(cdp, center, 30, 130));
      await record(page, 'close zoom', () => pinch(cdp, center, 130, 25));
      await record(page, 'next photo', () => swipe(cdp, { x: width - 60, y: center.y }, { x: 40, y: center.y }));
    },
    'ride-hailing': async () => {
      await page.getByRole('button', { name: 'Hoạt động' }).click();
      await page.waitForTimeout(500);
      await record(page, 'open route map', () => appOnScreen.locator('[role="button"]').last().click());
      await page.locator('[data-cau-giay-map="true"]').waitFor();
      await record(page, 'zoom map', () => pinch(cdp, { x, y: height * 0.35 }, 30, 120));
    },
  };
  for (const app of ['internet-messaging', 'photos', 'ecommerce', 'ride-hailing', 'banking']) {
    await record(page, `open ${app}`, () => page.locator(`[data-launch-app="${app}"]`).first().click());
    await insideApp[app]?.();
    await record(page, `home from ${app}`, () => swipe(cdp, { x, y: height - 14 }, { x, y: height - 180 }));
  }
  // Pin one clue, because the confrontation needs it.
  await page.locator('[data-launch-app="phone"]').first().click();
  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  const call = evidence.filter({ hasText: '0909 888 999' }).first();
  await call.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(500);
  const box = await call.boundingBox();
  await record(page, 'hold evidence', () =>
    swipe(cdp, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, 50));
  await page.getByRole('button', { name: 'Ghim', exact: true }).click();
  await page.waitForTimeout(700);
  await swipe(cdp, { x, y: height - 14 }, { x, y: height - 180 });
  await page.waitForTimeout(700);
  await record(page, 'open notebook', () => page.locator('[data-notebook-tab]').first().click(), 1200);
  await record(page, 'pan notebook board', () => swipe(cdp, { x: x + 80, y: height * 0.6 }, { x: x - 80, y: height * 0.45 }, 40));
  await page.getByRole('button', { name: /Đối chất/i }).click();
  await page.locator('[data-suspect-polaroid="suspect_01"]').click();
  await record(page, 'open confrontation', () =>
    page.getByRole('dialog', { name: 'Xác nhận đối chất' }).getByRole('button', { name: /!/ }).click(), 1500);
  await record(page, 'confrontation talk', () => page.locator('.confrontation-choice').first().click(), 5000);
  console.table(rows);
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
