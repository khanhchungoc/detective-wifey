import { expect, test } from '@playwright/test';
import {
  activeEvidence,
  launchApp,
  longPressAndPin,
  startCleanPhone,
  swipeDownControlCenter,
  swipeRightBack,
  swipeUpHome,
} from './helpers/phone';

test.describe('Phone Shell @smoke', () => {
  test('renders home screen, launches dock app, and returns home via home bar and swipe-up', async ({ page }) => {
    const errors = await startCleanPhone(page);

    // Home screen clock and core launchers are visible
    await expect(page.locator('[data-launch-app="internet-messaging"]')).toBeVisible();
    await expect(page.locator('[data-launch-app="banking"]')).toBeVisible();
    await expect(page.locator('[data-launch-app="ecommerce"]')).toBeVisible();
    await expect(page.locator('[data-launch-app="photos"]')).toBeVisible();

    // Launch Zola and return via bottom home button (rendered on both iOS and Android)
    await launchApp(page, 'internet-messaging');
    await page.getByRole('button', { name: 'Về trang chủ' }).click();
    await expect(page.locator('[data-app-surface]')).toBeHidden();

    // Launch Safali and return via upward swipe from home bar
    await launchApp(page, 'web-browser');
    await swipeUpHome(page);
    await expect(page.locator('[data-app-surface]')).toBeHidden();

    // Launch Comms (Phone): swipe-right from root must NOT exit to home; swipe-up returns home
    await launchApp(page, 'phone');
    await swipeRightBack(page);
    await expect(page.locator('[data-app-surface]')).toBeVisible();
    await swipeUpHome(page);
    await expect(page.locator('[data-app-surface]')).toBeHidden();

    expect(errors).toEqual([]);
  });

  test('opens Control Center and navigates to Level Selector sheet', async ({ page }) => {
    const errors = await startCleanPhone(page);

    const controlCenter = page.getByRole('dialog', { name: 'Trung tâm điều khiển' });
    await swipeDownControlCenter(page);
    const levelsButton = controlCenter.getByRole('button', { name: 'Chọn màn chơi' });
    await expect(levelsButton).toBeVisible();
    await levelsButton.click();

    // Leaving keeps the save, so no question is needed here.
    await expect(page.locator('[data-husband-id="husband_01"]')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('plays the opening dialogue again when the player restarts the level', async ({ page }) => {
    const errors = await startCleanPhone(page);

    await swipeDownControlCenter(page);
    await page.getByRole('dialog', { name: 'Trung tâm điều khiển' }).getByRole('button', { name: 'Chơi lại' }).click();

    await expect(page.getByRole('button', { name: 'Bỏ qua' })).toBeVisible();
    await expect(page.locator('[data-phone-lockscreen]')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('opens case file cleanly above NotebookTab and returns to start screen without errors', async ({ page }) => {
    const errors = await startCleanPhone(page);

    const controlCenter = page.getByRole('dialog', { name: 'Trung tâm điều khiển' });
    await swipeDownControlCenter(page);

    await controlCenter.getByRole('button', { name: 'Hồ sơ vụ án' }).click();
    const caseDialog = page.locator('[data-briefing-phase="recall"]');
    await expect(caseDialog).toBeVisible();
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-hidden', 'true');
    await caseDialog.getByRole('button', { name: 'Đóng' }).click();
    await expect(caseDialog).toBeHidden();

    await swipeDownControlCenter(page);
    await controlCenter.getByRole('button', { name: 'Về màn tiêu đề' }).click();
    await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('keeps pinned clues through Back, the level hub and a restart request', async ({ page }) => {
    const errors = await startCleanPhone(page);
    const goBack = () => page.evaluate(() => window.history.back());
    const badge = page.locator('[data-evidence-badge]');
    const controlCenter = page.getByRole('dialog', { name: 'Trung tâm điều khiển' });

    await launchApp(page, 'internet-messaging');
    await longPressAndPin(page, activeEvidence(page).first());
    await expect(badge).toHaveText('1');

    // Back closes the app first, and asks to leave the game only from home.
    await goBack();
    await expect(page.locator('[data-app-surface]')).toBeHidden();
    await goBack();
    const exit = page.getByRole('button', { name: 'Tiếp tục chơi' });
    await exit.click();
    await expect(exit).toBeHidden();

    // Restart deletes clues, so it asks first.
    await swipeDownControlCenter(page);
    await controlCenter.getByRole('button', { name: 'Chơi lại' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Giữ lại' }).click();
    await expect(badge).toHaveText('1');

    // The hub keeps the save. Another level would replace it, so that asks. The same level resumes it.
    if (!(await controlCenter.isVisible())) await swipeDownControlCenter(page);
    await controlCenter.getByRole('button', { name: 'Chọn màn chơi' }).click();
    await page.locator('[data-husband-id="husband_01"]').click();
    await page.locator('[data-level-tab="case_00"]').click();
    await page.locator('[data-case-id="case_00"]').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Giữ lại' }).click();
    await page.locator('[data-level-tab="case_01"]').click();
    // The hub ignores a second start tap for a moment (double-tap guard), so repeat it.
    await expect(async () => {
      await page.locator('[data-case-id="case_01"]').click({ timeout: 500 });
      await expect(page.locator('[data-phone-lockscreen]')).toBeVisible({ timeout: 500 });
    }).toPass();
    await expect(badge).toHaveText('1');

    expect(errors).toEqual([]);
  });
});
