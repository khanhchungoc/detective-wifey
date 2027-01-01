import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './helpers/phone';

const gameKeys = (page: Page) =>
  page.evaluate(() => Object.keys(window.localStorage).filter((key) => /^detective[:_]/.test(key)));

async function openFolder(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.locator('[data-husband-id="husband_01"]').click();
}

test('the trash button clears the saved game only after confirmation', async ({ page }) => {
  const errors = collectErrors(page);
  // Seed once, so the reload after "Xoá" does not bring the save back.
  await page.addInitScript(() => {
    if (window.sessionStorage.getItem('e2e:seeded')) return;
    window.localStorage.clear();
    window.localStorage.setItem(
      'detective:v3:jealous_wife:progress',
      JSON.stringify({
        schemaVersion: 3,
        unlockedHusbandId: 'husband_01',
        unlockedLevel: 3,
        bestStarRatings: { case_01: 3 },
        earnedWifeTitles: [],
        audioMutePreference: false,
      }),
    );
    window.sessionStorage.setItem('e2e:seeded', '1');
  });
  await page.goto('/');
  await openFolder(page);
  const level3 = page.locator('[data-level-file="case_03"]');
  await expect(level3).toHaveAttribute('data-level-unlocked', 'true');

  const trash = page.getByRole('button', { name: 'Xoá dữ liệu' });
  const dialog = page.getByRole('alertdialog');
  await trash.click();
  await dialog.getByRole('button', { name: 'Huỷ' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(level3).toHaveAttribute('data-level-unlocked', 'true');
  expect(await gameKeys(page)).toContain('detective:v3:jealous_wife:progress');

  await trash.click();
  await dialog.getByRole('button', { name: 'Xoá', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  expect(await gameKeys(page)).toEqual([]);

  await openFolder(page);
  await expect(level3).toHaveAttribute('data-level-unlocked', 'false');
  expect(errors).toEqual([]);
});
