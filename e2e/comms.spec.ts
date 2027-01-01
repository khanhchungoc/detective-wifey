import { expect, test } from '@playwright/test';
import {
  launchApp,
  longPressAndPin,
  startCleanPhone,
  touchHold,
  touchSwipe,
} from './helpers/phone';

test.describe('Comms (Phone & SMS) Apps', () => {
  test('opens Phone call log and switches call filters cleanly', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'phone');
    await expect(page.getByRole('group', { name: 'Lọc cuộc gọi' })).toBeVisible();

    const firstTarget = page.locator('[data-app-viewport] [data-evidence-target="true"]').first();
    await expect(firstTarget).toBeVisible();
    await longPressAndPin(page, firstTarget);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    await page.getByRole('button', { name: 'Danh bạ' }).click();
    const firstContactRow = page.locator('.phone-contact-row [data-evidence-target="true"]').first();
    await expect(firstContactRow).toBeVisible();
    await longPressAndPin(page, firstContactRow);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    await page.locator('.phone-contact-row .phone-info').first().click();
    const contactSheet = page.getByRole('dialog', { name: 'Chi tiết liên hệ' });
    await expect(contactSheet).toBeVisible();
    await page.waitForTimeout(300);
    const sheetEvidenceTarget = contactSheet.locator('[data-evidence-target="true"]').first();
    await expect(sheetEvidenceTarget).toBeVisible();
    // The sheet shows the contact that the row above already pinned, so it offers to unpin.
    await expect(sheetEvidenceTarget).toHaveAttribute('data-pinned', 'true');
    const box = await sheetEvidenceTarget.boundingBox();
    if (!box) throw new Error('Missing contact evidence target');
    await touchHold(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, async () => {
      await expect(page.getByRole('button', { name: 'Bỏ ghim' })).toBeVisible();
    });

    expect(errors).toEqual([]);
  });

  test('pins a contact note from its header, and a short tap there only folds the note', async ({ page }) => {
    const errors = await startCleanPhone(page, 'case_00');
    await page.locator('[data-tutorial-step="goal"]').getByRole('button', { name: 'Bỏ qua' }).click();
    await launchApp(page, 'phone');
    await page.getByRole('button', { name: 'Danh bạ' }).click();
    await page.locator('.phone-contact-row', { hasText: 'Tùng Sửa Xe' }).locator('.phone-info').click();
    const note = page.locator('.phone-notes-interactive');
    const header = note.getByRole('button', { name: 'Ghi chú' });
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    await header.tap();
    await expect(header).toHaveAttribute('aria-expanded', 'false');
    await header.press('Enter');
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: 'Ghim', exact: true })).toHaveCount(0);
    await longPressAndPin(page, header);
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-game-toast]')).toHaveText('Đã ghim');
    expect(errors).toEqual([]);
  });

  test('opens contact profile pic fullscreen on tap and closes on swipe down', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'phone');
    await page.getByRole('button', { name: 'Danh bạ' }).click();
    await page.locator('.phone-contact-row .phone-info').first().click();

    const contactSheet = page.getByRole('dialog', { name: 'Chi tiết liên hệ' });
    await expect(contactSheet).toBeVisible();

    const avatarTrigger = contactSheet.locator('[data-avatar-preview-trigger]').first();
    await expect(avatarTrigger).toBeVisible();
    const triggerBox = await avatarTrigger.boundingBox();
    expect(triggerBox && triggerBox.width >= 44 && triggerBox.height >= 44).toBe(true);
    await avatarTrigger.click();

    const lightbox = page.locator('[data-photo-lightbox]');
    await expect(lightbox).toBeVisible();

    const stageBox = await lightbox.locator('[data-photo-stage]').boundingBox();
    if (!stageBox) throw new Error('Missing lightbox stage');
    const cx = stageBox.x + stageBox.width / 2;
    const cy = stageBox.y + stageBox.height / 2;
    await touchSwipe(page, { x: cx, y: cy }, { x: cx, y: cy + 160 });

    await expect(lightbox).toHaveCount(0);
    await expect(contactSheet).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('opens SMS Messages, searches threads, and pins SMS evidence via long-press', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'messages');
    await expect(page.getByRole('textbox', { name: 'Tìm kiếm tin nhắn' })).toBeVisible();

    const firstTarget = page.locator('[data-app-viewport] [data-evidence-target="true"]').first();
    await expect(firstTarget).toBeVisible();
    await longPressAndPin(page, firstTarget);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    // Open a conversation thread and confirm the bottom composer bar is visible
    await page.locator('.messages-thread-row').first().click();
    const composer = page.getByLabel('Khung soạn tin nhắn');
    await expect(composer).toBeVisible();
    const box = await composer.boundingBox();
    const vp = page.viewportSize();
    expect(box && vp && box.y + box.height <= vp.height).toBe(true);

    expect(errors).toEqual([]);
  });
});
