import { expect, test, type Page } from '@playwright/test';
import {
  clearStorageOnFirstLoad,
  collectErrors,
  launchApp,
  openLevelToLockscreen,
  swipeDownControlCenter,
  touchSwipe,
} from './helpers/phone';

test.use({ reducedMotion: 'no-preference' });

type PopupFrame = {
  scrimOpacity: number;
  cardOpacity: number;
  cardTransform: string;
  pointerEvents: string;
};

type ProbeWindow = Window & {
  __popupFrames?: Record<string, PopupFrame[]>;
  __popupObserver?: MutationObserver;
};

/** A touch on the dimmed screen, here on an element behind it, must not close the card or reach the game. */
async function tapDimmed(page: Page, selector: string): Promise<void> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`No box for ${selector}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function installPopupProbe(page: Page, step: string): Promise<void> {
  await page.evaluate((targetStep) => {
    const w = window as ProbeWindow;
    w.__popupFrames ??= {};
    w.__popupFrames[targetStep] = [];
    w.__popupObserver?.disconnect();

    let rafId = 0;
    const sample = () => {
      const scrim = document.querySelector<HTMLElement>(`[data-tutorial-step="${targetStep}"]`);
      const card = scrim?.firstElementChild as HTMLElement | null;
      if (scrim && card) {
        const scrimStyle = getComputedStyle(scrim);
        const cardStyle = getComputedStyle(card);
        w.__popupFrames![targetStep].push({
          scrimOpacity: Number(scrimStyle.opacity),
          cardOpacity: Number(cardStyle.opacity),
          cardTransform: cardStyle.transform,
          pointerEvents: scrimStyle.pointerEvents,
        });
      }
      rafId = requestAnimationFrame(sample);
    };

    const observer = new MutationObserver(() => {
      if (document.querySelector(`[data-tutorial-step="${targetStep}"]`) && !rafId) {
        rafId = requestAnimationFrame(sample);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    w.__popupObserver = observer;

    if (document.querySelector(`[data-tutorial-step="${targetStep}"]`)) {
      rafId = requestAnimationFrame(sample);
    }
  }, step);
}

async function readPopupFrames(page: Page, step: string): Promise<PopupFrame[]> {
  return page.evaluate((targetStep) => {
    const w = window as ProbeWindow;
    w.__popupObserver?.disconnect();
    return w.__popupFrames?.[targetStep] ?? [];
  }, step);
}

test.describe('Level 0 tutorial popup motion', () => {
  test('animates centered and coach popups on open and close', async ({ page }) => {
    const errors = collectErrors(page);
    await clearStorageOnFirstLoad(page);
    await openLevelToLockscreen(page, 'case_00');

    // Probe Step 1 (goal) before unlocking so open animation frames are captured from frame 0.
    await installPopupProbe(page, 'goal');

    const vp = page.viewportSize();
    if (!vp) throw new Error('No viewport');
    await touchSwipe(page, { x: vp.width / 2, y: vp.height - 20 }, { x: vp.width / 2, y: vp.height - 320 });
    await expect(page.locator('[data-phone-lockscreen]')).toHaveCount(0);

    const goalDialog = page.locator('[data-tutorial-step="goal"]');
    await expect(goalDialog).toBeVisible();
    await expect.poll(async () => goalDialog.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);

    const openGoalFrames = await readPopupFrames(page, 'goal');
    expect(
      openGoalFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'goal popup animates opacity on open',
    ).toBe(true);
    expect(
      openGoalFrames.some(frame => frame.cardTransform !== 'none'),
      'goal popup animates transform on open',
    ).toBe(true);

    await tapDimmed(page, '[data-launch-app="messages"]');
    await expect(goalDialog).toBeVisible();
    await expect(page.locator('[data-app-instance]')).toHaveCount(0);

    // Probe Step 1 close animation and Step 2 (open_messages) open animation.
    await installPopupProbe(page, 'goal');
    await goalDialog.getByRole('button', { name: 'Bắt đầu thôi' }).click();
    await expect(goalDialog).toHaveCount(0);

    const closeGoalFrames = await readPopupFrames(page, 'goal');
    expect(
      closeGoalFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'goal popup animates opacity on close',
    ).toBe(true);
    expect(
      closeGoalFrames.some(frame => frame.pointerEvents === 'none'),
      'goal scrim stops blocking pointer events on close',
    ).toBe(true);

    // The menu tip comes first: it marks the arrow, and the swipe works once the card is closed.
    const arrow = page.locator('[data-notification-swipe-hint]');
    await expect(page.locator('[data-tutorial-step="open_control_center"]')).toBeVisible({ timeout: 4000 });
    await expect(arrow).toBeVisible();
    await page.locator('[data-tutorial-step="open_control_center"]').getByRole('button', { name: 'Đã hiểu' }).click();
    await expect(page.locator('[data-tutorial-step]')).toHaveCount(0);
    await swipeDownControlCenter(page);
    const menu = page.getByRole('dialog', { name: 'Trung tâm điều khiển' });
    await expect(menu.getByRole('button', { name: 'Chơi lại' })).toBeInViewport();
    await expect(page.locator('[data-tutorial-step]')).toHaveCount(0);
    await menu.getByRole('button', { name: 'Đóng trung tâm điều khiển' }).click();
    await expect(arrow).toHaveCount(0);

    // Next comes the sixth sense card: one press, free of charge, shows a hint and closes the card.
    const senseCoach = page.locator('[data-tutorial-step="sixth_sense"]');
    await expect(senseCoach).toBeVisible({ timeout: 4000 });
    const sense = page.locator('[data-sixth-sense]');
    await tapDimmed(page, '[data-launch-app="messages"]');
    await expect(senseCoach).toBeVisible();
    await expect(page.locator('[data-app-instance]')).toHaveCount(0);
    await sense.click();
    await expect(senseCoach).toHaveCount(0);
    await page.getByRole('button', { name: 'Bỏ qua cắt cảnh' }).click();
    await expect(page.locator('[data-sixth-sense-bubble]')).toBeVisible();
    await expect(sense).toHaveAttribute('aria-label', /còn 3 lượt/);
    await expect(page.locator('[data-launch-app="messages"] [data-sixth-sense-mark]')).toBeVisible();
    await page.getByRole('button', { name: 'Đóng gợi ý' }).click();

    // Wait for Step 2 coach card (triggers ~1.5s after the menu closes) and verify open + close motion.
    await installPopupProbe(page, 'open_messages');
    const messagesCoach = page.locator('[data-tutorial-step="open_messages"]');
    await expect(messagesCoach).toHaveCount(0);
    await expect(messagesCoach).toBeVisible({ timeout: 4000 });
    await expect.poll(async () => messagesCoach.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);

    const openCoachFrames = await readPopupFrames(page, 'open_messages');
    expect(
      openCoachFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'coach popup animates opacity on open',
    ).toBe(true);
    expect(
      openCoachFrames.some(frame => frame.cardTransform !== 'none'),
      'coach popup slides in from the top on open',
    ).toBe(true);

    await installPopupProbe(page, 'open_messages');
    await messagesCoach.getByRole('button', { name: 'Đã hiểu' }).click();
    await expect(messagesCoach).toHaveCount(0);

    const closeCoachFrames = await readPopupFrames(page, 'open_messages');
    expect(
      closeCoachFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'coach popup animates opacity on close',
    ).toBe(true);
    expect(
      closeCoachFrames.some(frame => frame.cardTransform !== 'none'),
      'coach popup slides back to the top on close',
    ).toBe(true);

    // On a reopened card the bright target closes it and opens the app.
    // Opening Messages alone shows no new card: the next step needs the "Tùng Sửa Xe" thread.
    await page.getByRole('button', { name: 'Xem lại gợi ý' }).click();
    await expect(messagesCoach).toBeVisible();
    await tapDimmed(page, '[data-launch-app="phone"]');
    await expect(messagesCoach).toBeVisible();
    await expect(page.locator('[data-app-instance]')).toHaveCount(0);
    await launchApp(page, 'messages');
    await expect(messagesCoach).toHaveCount(0);
    await expect(page.locator('.messages-thread-row').first()).toBeVisible();

    // Open "Tùng Sửa Xe" conversation -> delays ~1.5s before Step 4 (pin_message) appears, then verify skip close.
    await installPopupProbe(page, 'pin_message');
    await page.locator('.messages-thread-row', { hasText: 'Tùng Sửa Xe' }).first().click();
    const pinCoach = page.locator('[data-tutorial-step="pin_message"]');
    await expect(pinCoach).toHaveCount(0);
    await expect(pinCoach).toBeVisible({ timeout: 4000 });
    await expect.poll(async () => pinCoach.evaluate(el => Number(getComputedStyle(el).opacity))).toBe(1);

    const openPinFrames = await readPopupFrames(page, 'pin_message');
    expect(
      openPinFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'pin_message popup animates opacity on open',
    ).toBe(true);

    await installPopupProbe(page, 'pin_message');
    await pinCoach.getByRole('button', { name: 'Bỏ qua' }).click();
    await expect(pinCoach).toHaveCount(0);

    const closePinFrames = await readPopupFrames(page, 'pin_message');
    expect(
      closePinFrames.some(frame => frame.cardOpacity > 0 && frame.cardOpacity < 1),
      'pin_message popup animates opacity on skip close',
    ).toBe(true);

    // A skipped guide can be shown again.
    await page.getByRole('button', { name: 'Xem lại gợi ý' }).click();
    await expect(pinCoach).toBeVisible();
    await expect(pinCoach).toHaveAttribute('data-tutorial-placement', 'top');

    expect(errors).toEqual([]);
  });

  test('defaults level selector to Màn 0 when player has not played it yet', async ({ page }) => {
    const errors = collectErrors(page);
    await clearStorageOnFirstLoad(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await page.locator('[data-husband-id="husband_01"]').click();

    await expect(page.locator('[data-level-file="case_00"]')).toHaveAttribute('aria-hidden', 'false');
    await expect(page.locator('[data-level-file="case_01"]')).toHaveAttribute('aria-hidden', 'true');
    expect(errors).toEqual([]);
  });
});
