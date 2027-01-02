import { expect, test } from '@playwright/test';
import { activeEvidence, clearStorageOnFirstLoad, collectErrors, launchApp, openLevelToLockscreen, unlockBySwipeUp } from './helpers/phone';

test('the Level 2 hidden chat shows up only for its code in the Zola search box', async ({ page }) => {
  const errors = collectErrors(page);
  await clearStorageOnFirstLoad(page);
  await page.addInitScript(() => {
    window.localStorage.setItem('detective:v3:jealous_wife:progress', JSON.stringify({
      schemaVersion: 3, unlockedHusbandId: 'husband_01', unlockedLevel: 2, bestStarRatings: { case_01: 3 }, earnedWifeTitles: [], audioMutePreference: false,
    }));
  });
  await openLevelToLockscreen(page, 'case_02');
  await unlockBySwipeUp(page);
  await launchApp(page, 'internet-messaging');

  const app = page.locator('[data-app-instance]:not([hidden])');
  const search = app.getByPlaceholder('Tìm kiếm');
  const hidden = app.getByText('Lừa Đảo - Đừng Nghe');
  await app.getByRole('button', { name: 'Khác', exact: true }).click();
  await expect(activeEvidence(page).first()).toBeVisible();
  await expect(hidden).toHaveCount(0);
  for (const wrong of ['Lừa Đảo', '1208']) {
    await search.fill(wrong);
    await expect(app.getByText('Không tìm thấy')).toBeVisible();
  }

  await search.fill('');
  await app.getByRole('button', { name: 'Ưu tiên', exact: true }).click();
  await search.pressSequentially('1209');
  await expect(app.getByText('Trò chuyện đã ẩn')).toBeVisible();
  await expect(app.getByText('Về nhà nhớ xóa tin nha anh.')).toBeVisible();
  await expect(hidden).toBeVisible();
  await hidden.click();
  await app.getByRole('button', { name: 'Quay lại danh sách chat' }).click();
  await app.getByRole('button', { name: 'Quay lại', exact: true }).click();

  // Still hidden after the first unlock, and the code opens the list again.
  await app.getByRole('button', { name: 'Khác', exact: true }).click();
  await expect(hidden).toHaveCount(0);
  await search.fill('1209');
  await expect(hidden).toBeVisible();
  expect(errors).toEqual([]);
});
