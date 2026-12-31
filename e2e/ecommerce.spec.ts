import { expect, test } from '@playwright/test';
import {
  launchApp,
  longPressAndPin,
  startCleanPhone,
} from './helpers/phone';

test.describe('Shopoo (E-Commerce) App', () => {
  test('opens orders/activity view and pins order evidence via long-press', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await launchApp(page, 'ecommerce');

    // Navigate to Profile ("Tôi") -> All Orders ("Tất cả đơn") where order evidence lives
    await page.getByRole('button', { name: 'Tôi', exact: true }).click();
    await page.getByRole('button', { name: 'Tất cả đơn' }).click();

    const target = page.locator('[data-app-viewport] [data-evidence-target="true"]').first();
    await expect(target).toBeVisible();
    await longPressAndPin(page, target);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    expect(errors).toEqual([]);
  });

  test('keeps the order detail still while pressed, and opens the chat with its shop', async ({ page }) => {
    const errors = await startCleanPhone(page);
    await launchApp(page, 'ecommerce');
    await page.getByRole('button', { name: 'Tôi', exact: true }).click();
    await page.getByRole('button', { name: 'Tất cả đơn' }).click();
    await page.locator('.ecommerce-order', { hasText: 'Lụa Satin' }).click();

    // A pin target can fill the screen, so any press effect shows as a flicker.
    const detail = page.locator('.ecommerce-sheet [data-evidence-target="true"]');
    await expect(detail).toBeVisible();
    await detail.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', button: 0, clientX: 100, clientY: 400 });
    await page.waitForTimeout(200);
    expect(await detail.evaluate((el) => [getComputedStyle(el).opacity, getComputedStyle(el).transform])).toEqual(['1', 'none']);

    // The finger still touches the screen when the dialog opens, so its text must not be selectable.
    const dialog = page.getByRole('dialog').filter({ has: page.locator('#universal-evidence-title') });
    await expect(dialog).toBeVisible();
    expect(await dialog.getByText('Set váy lụa công sở').evaluate((el) => getComputedStyle(el).userSelect)).toBe('none');
    await dialog.getByRole('button', { name: 'Bỏ qua' }).click();

    await page.getByRole('button', { name: 'Chat với shop' }).click();
    await expect(page.getByText(/15\/09 - 15\/10/)).toBeVisible();
    await expect(page.locator('.ecommerce-sheet')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
