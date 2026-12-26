import { expect, test, type Page } from '@playwright/test';
import { clearStorageOnFirstLoad, collectErrors } from './helpers/phone';

test.use({ reducedMotion: 'no-preference' });

type Box = { left: number; top: number; width: number; height: number };

function expectSameBox(actual: Box, expected: Box): void {
  for (const side of ['left', 'top', 'width', 'height'] as const) {
    expect(Math.abs(actual[side] - expected[side]), side).toBeLessThan(1);
  }
}

/** Clicks `target` and returns the cover box at the closed end of the motion that the click starts. */
async function coverBoxWhenClosed(page: Page, target: string): Promise<Box> {
  return page.evaluate(async (selector) => {
    const button = [...document.querySelectorAll<HTMLElement>(selector)].at(0)!;
    button.click();
    const running = () =>
      document.querySelector('[data-folder-cover]')?.parentElement?.getAnimations().length ?? 0;
    while (!running()) await new Promise((resolve) => setTimeout(resolve, 0));
    const anims = document.getAnimations().filter((anim) => anim.playState === 'running');
    const times = anims.map((anim) => anim.currentTime);
    anims.forEach((anim) => {
      anim.pause();
      anim.currentTime = 0;
    });
    const { left, top, width, height } = document
      .querySelector('[data-folder-cover]')!
      .getBoundingClientRect();
    anims.forEach((anim, i) => {
      anim.currentTime = times[i];
      anim.play();
    });
    return { left, top, width, height };
  }, target);
}

test('the case file opens in place, keeps its cover on the left and closes back', async ({ page }) => {
  const errors = collectErrors(page);
  await clearStorageOnFirstLoad(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  const folder = page.locator('[data-husband-id="husband_01"]');
  await expect(folder).toBeVisible();
  await page.waitForTimeout(600); // The screen entry animation must finish before the measurement.
  const closed = await folder.evaluate((el): Box => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { left, top, width, height };
  });

  expectSameBox(await coverBoxWhenClosed(page, '[data-husband-id="husband_01"]'), closed);

  const cover = page.locator('[data-folder-cover]');
  const inside = page.locator('[data-folder-inside]');
  const board = page.locator('[data-level-file="case_00"]');
  await expect
    .poll(async () => {
      const [c, b] = [await inside.boundingBox(), await board.boundingBox()];
      return Boolean(c && b && c.x + c.width <= b.x);
    })
    .toBe(true);

  await expect(page.locator('header').getByRole('button', { name: 'Đổi hồ sơ' })).toBeVisible();
  expectSameBox(await coverBoxWhenClosed(page, 'header button'), closed);
  await expect(folder).toBeVisible();
  await expect(cover).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the case file opens and closes at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await clearStorageOnFirstLoad(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.locator('[data-husband-id="husband_01"]').click();
  await page.getByRole('button', { name: 'Đổi hồ sơ' }).click();
  await expect(page.locator('[data-husband-id="husband_01"]')).toBeVisible();
});
