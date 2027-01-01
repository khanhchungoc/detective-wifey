import { expect, test } from '@playwright/test';
import { startCleanPhone } from './helpers/phone';

test.describe('Sixth sense hint list @smoke', () => {
  test('opens on the second press, replays for free, asks for one more and closes', async ({ page }) => {
    await page.clock.install();
    const errors = await startCleanPhone(page);
    const eye = page.locator('[data-sixth-sense]');
    const bubble = page.locator('[data-sixth-sense-bubble]');
    const cutIn = page.locator('[data-cut-in="sixth-sense"]');

    // The eye sits a gap below the notebook tab.
    const tab = (await page.locator('[data-notebook-tab]').boundingBox())!;
    expect((await eye.boundingBox())!.y - (tab.y + tab.height)).toBeGreaterThanOrEqual(15);

    await eye.click();
    await page.getByRole('button', { name: 'Bỏ qua cắt cảnh' }).click();
    const first = await bubble.innerText();
    await page.getByRole('button', { name: 'Đóng gợi ý' }).click();
    await expect(eye).toHaveAttribute('aria-label', /còn 2 lượt/);

    await eye.click();
    const drawer = page.getByRole('dialog', { name: 'Giác quan thứ 6' });
    await expect(drawer).toBeVisible();
    await expect(drawer.locator('li')).toHaveCount(1);
    await expect(drawer.getByRole('button', { name: /^Hồi sau 00:\d\d$/ })).toBeDisabled();

    // Replay: the still picture and the line at once, no use spent, the list stays.
    await drawer.getByRole('button', { name: first }).click();
    await expect(bubble).toHaveText(first);
    await page.getByRole('button', { name: 'Đóng gợi ý' }).click();
    await expect(cutIn).toHaveCount(0);
    await expect(drawer).toContainText('Còn 2 lượt giác quan');

    await page.clock.fastForward(30_000);
    await drawer.getByRole('button', { name: 'Hỏi thêm' }).click();
    await expect(drawer).toHaveCount(0);
    await page.getByRole('button', { name: 'Bỏ qua cắt cảnh' }).click();
    await expect(bubble).not.toHaveText(first);
    await page.getByRole('button', { name: 'Đóng gợi ý' }).click();
    await expect(eye).toHaveAttribute('aria-label', /còn 1 lượt/);

    // Close by the X, by the eye tag and by the dimmed screen.
    for (const close of [
      () => drawer.getByRole('button', { name: 'Đóng giác quan thứ 6' }).click(),
      () => page.locator('[data-sixth-sense-tag]').click(),
      () => page.locator('[data-sixth-sense-list]').click({ position: { x: 10, y: 120 } }),
    ]) {
      await eye.click();
      await expect(drawer.locator('li')).toHaveCount(2);
      await close();
      await expect(drawer).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
});
