import { expect, test } from '@playwright/test';
import {
  clearStorageOnFirstLoad, collectErrors, launchApp, openedChatBubble, openLevelToLockscreen,
  startCleanPhone, swipeDownControlCenter, touchSwipe, unlockBySwipeUp,
} from './helpers/phone';

test.describe('Lock screen @smoke', () => {
  test('locks from the Control Center and returns to the same chat', async ({ page }) => {
    const errors = await startCleanPhone(page);
    await launchApp(page, 'internet-messaging');
    await page.locator('[data-app-viewport]').getByText('Vợ', { exact: true }).first().click();
    await openedChatBubble(page);

    const lock = page.locator('[data-phone-lockscreen]');
    const trigger = page.locator('[data-control-center-trigger]');
    const lockPhone = async () => {
      await swipeDownControlCenter(page);
      await page.getByRole('button', { name: 'Khóa màn hình' }).click();
      await expect(lock).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    };

    // The swipe starts at the bottom edge, which must not send the hidden app home.
    await lockPhone();
    await unlockBySwipeUp(page);
    await openedChatBubble(page);

    // Back belongs to the lock screen, not to the chat behind it.
    await lockPhone();
    await page.evaluate(() => window.history.back());
    await expect(lock).toHaveCount(0);
    await expect(page.locator('[data-briefing-phase]')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('shows no home bar, ignores a short swipe, and unlocks on a full swipe up', async ({ page }) => {
    const errors = collectErrors(page);
    await clearStorageOnFirstLoad(page);
    const lock = await openLevelToLockscreen(page);

    // The shell home bar (.phone-system-home) must not render while locked.
    await expect(lock).toBeVisible();
    await expect(page.locator('.phone-system-home')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Về trang chủ' })).toHaveCount(0);

    // A 40px swipe is below the unlock threshold.
    const vp = page.viewportSize();
    if (!vp) throw new Error('No viewport');
    const x = vp.width / 2;
    await touchSwipe(page, { x, y: vp.height - 20 }, { x, y: vp.height - 60 });
    await expect(lock).toBeVisible();

    await unlockBySwipeUp(page);
    await expect(page.locator('[data-launch-app="internet-messaging"]')).toBeVisible();
    await expect(page.locator('[data-launch-app="banking"]')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('unlocks on a touch swipe that starts mid-screen over a notification, and the home clock shows story time', async ({ page }) => {
    await clearStorageOnFirstLoad(page);
    const lock = await openLevelToLockscreen(page);
    const vp = page.viewportSize();
    if (!vp) throw new Error('No viewport');
    const x = vp.width / 2;
    await touchSwipe(page, { x, y: vp.height * 0.7 }, { x, y: vp.height * 0.7 - 260 });
    await expect(lock).toHaveCount(0);
    const clock = page.locator('.phone-clock-widget');
    await expect(clock).toContainText('23:4');
    await expect(clock).toContainText('15 tháng 10');
  });

  test('reuses homescreen squircle icons on notifications and scrolls overflowing lockscreen notifications', async ({ page }) => {
    const errors = collectErrors(page);
    await clearStorageOnFirstLoad(page);
    const lock = await openLevelToLockscreen(page, 'case_00');

    // Notification uses light glass-subtle and squircle icon styling (no dark glass-elevated)
    const notif = lock.locator('[data-lockscreen-notification="messages"]');
    await expect(notif).toBeVisible();
    await expect(notif).toHaveClass(/glass-subtle/);
    await expect(notif).not.toHaveClass(/glass-elevated/);

    // Verify non-overflowing notification stack leaves overflow visible so shadows are not clipped
    const scrollBox = lock.locator('[data-lockscreen-notifications]');
    await expect(scrollBox).toBeVisible();
    const initialOverflow = await scrollBox.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return { overflowX: style.overflowX, overflowY: style.overflowY };
    });
    expect(initialOverflow).toEqual({ overflowX: 'visible', overflowY: 'visible' });

    // Verify notification scroll container allows touch scrolling when content overflows
    const scrolled = await scrollBox.evaluate((el) => {
      // Simulate overflow with extra cloned items to verify scroll container behavior on touch/wheel
      const clone1 = el.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
      const clone2 = el.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
      const clone3 = el.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
      if (clone1 && clone2 && clone3) {
        el.append(clone1, clone2, clone3);
      }
      return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
    });
    expect(scrolled.scrollHeight).toBeGreaterThan(scrolled.clientHeight);

    const box = await scrollBox.boundingBox();
    if (!box) throw new Error('No notification scroll box');
    await touchSwipe(
      page,
      { x: box.x + box.width / 2, y: box.y + box.height - 16 },
      { x: box.x + box.width / 2, y: box.y + 16 },
    );
    const scrollTop = await scrollBox.evaluate((el) => el.scrollTop);
    expect(scrollTop).toBeGreaterThan(0);
    await expect(lock).toBeVisible();
    expect(errors).toEqual([]);
  });
});
