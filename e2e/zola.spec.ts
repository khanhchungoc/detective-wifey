import { expect, test } from '@playwright/test';
import {
  launchApp,
  longPressAndPin,
  startCleanPhone,
  swipeRightBack,
  touchSwipe,
} from './helpers/phone';

test.describe('Zola (Internet Messaging) App', () => {
  test('opens a chat thread, pins a message via long-press, and swipes back to thread list', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'internet-messaging');

    // Open first conversation thread
    const firstThread = page.locator('[data-app-viewport] [data-evidence-target="true"]').first();
    await expect(firstThread).toBeVisible();
    await firstThread.click();

    // Pin a message bubble inside the thread
    const firstBubble = page.locator('[data-app-viewport] [data-evidence-target="true"]').first();
    await expect(firstBubble).toBeVisible();
    await longPressAndPin(page, firstBubble);

    // Swipe right pops back to thread list (still inside app)
    await swipeRightBack(page);
    await expect(page.locator('[data-app-viewport]')).toBeVisible();
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    expect(errors).toEqual([]);
  });

  test('opens profile pic fullscreen from Zola inbox and chat header, and closes on swipe down', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'internet-messaging');
    const appViewport = page.locator('[data-app-instance]:not([hidden])');
    const inboxAvatar = appViewport.locator('[data-avatar-preview-trigger]').first();
    await expect(inboxAvatar).toBeVisible();
    const avatarBox = await inboxAvatar.boundingBox();
    expect(avatarBox && avatarBox.width >= 44 && avatarBox.height >= 44).toBe(true);
    await inboxAvatar.click();

    const lightbox = page.locator('[data-photo-lightbox]');
    await expect(lightbox).toBeVisible();
    await expect(appViewport.locator('[data-detail-layer]')).toHaveCount(0);

    const stageBox = await lightbox.locator('[data-photo-stage]').boundingBox();
    if (!stageBox) throw new Error('Missing lightbox stage');
    await touchSwipe(
      page,
      { x: stageBox.x + stageBox.width / 2, y: stageBox.y + stageBox.height / 2 },
      { x: stageBox.x + stageBox.width / 2, y: stageBox.y + stageBox.height / 2 + 160 },
    );
    await expect(lightbox).toHaveCount(0);

    // Open chat thread for that contact and click header avatar
    const row = inboxAvatar.locator('xpath=ancestor::*[@data-evidence-target="true"]').first();
    await row.click();
    const detailLayer = appViewport.locator('[data-detail-layer]');
    await expect(detailLayer).toBeVisible();

    const headerAvatar = detailLayer.locator('header [data-avatar-preview-trigger]').first();
    await expect(headerAvatar).toBeVisible();
    await headerAvatar.click();
    await expect(lightbox).toBeVisible();

    const stageBox2 = await lightbox.locator('[data-photo-stage]').boundingBox();
    if (!stageBox2) throw new Error('Missing lightbox stage');
    await touchSwipe(
      page,
      { x: stageBox2.x + stageBox2.width / 2, y: stageBox2.y + stageBox2.height / 2 },
      { x: stageBox2.x + stageBox2.width / 2, y: stageBox2.y + stageBox2.height / 2 + 160 },
    );
    await expect(lightbox).toHaveCount(0);
    await expect(detailLayer).toBeVisible();

    expect(errors).toEqual([]);
  });
});
