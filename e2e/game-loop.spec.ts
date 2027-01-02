import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  activeEvidence,
  launchApp,
  longPressAndPin,
  readPendingClipIds,
  startCleanPhone,
  swipeRightBack,
  swipeUpHome,
} from './helpers/phone';

/**
 * Level 1 (case_01) main loop: find clues in apps, pin them, connect them on the
 * evidence board, then confront the husband ("ĐỐI CHẤT").
 *
 * Win needs the three canonical strings (see level_01/meta.json knowledgeGraph):
 *   edge_order_phone          Shopee order  <-> late call to "Khoa BE" (same number)
 *   edge_one_month            Shopee gift card "Tròn 1 tháng ♡ 15/09 - 15/10" <-> "Khoa BE": "Ngày 15 này tròn 1 tháng rồi đó a"
 *   edge_booking_receipt      "Khoa BE": "vẫn cơm niêu như hôm trước" <-> card swipe COM NIEU PHO CO
 * and accusing the culprit, suspect_01 (alias "Khoa BE").
 */

const WIN_CLUE_COUNT = 5;

const PENDING_CLIP_IDS = readPendingClipIds('level_01');

async function pinShopeeOrder(page: Page): Promise<void> {
  await launchApp(page, 'ecommerce');
  await page.getByRole('button', { name: 'Tôi', exact: true }).click();
  await page.getByRole('button', { name: 'Tất cả đơn' }).click();
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: 'Set váy lụa công sở' }).first());
  await swipeUpHome(page);
}

async function pinGiftCard(page: Page): Promise<void> {
  await launchApp(page, 'ecommerce');
  // The app reopens the orders page; leave it to reach the chat button.
  await page.getByRole('button', { name: 'Quay lại', exact: true }).click();
  await page.getByRole('button', { name: 'Trò chuyện', exact: true }).click();
  await page.getByText('shop để thiệp trong hộp').first().click();
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: '15/09 - 15/10' }).first());
  await swipeUpHome(page);
}

async function openBankHistory(page: Page): Promise<void> {
  await launchApp(page, 'banking');
  await page.getByRole('button', { name: /Tài khoản & Thẻ/ }).click();
}

async function pinBankRows(page: Page, rows: string[]): Promise<void> {
  await openBankHistory(page);
  for (const row of rows) {
    await longPressAndPin(page, activeEvidence(page).filter({ hasText: row }).first());
  }
  await swipeUpHome(page);
}

async function pinKhoaCall(page: Page): Promise<void> {
  await launchApp(page, 'phone');
  await longPressAndPin(
    page,
    activeEvidence(page).filter({ hasText: 'Khoa BE' }).filter({ hasText: '23:20' }).first(),
  );
  await swipeUpHome(page);
}

async function pinMessage(page: Page, threadPreview: string, message: string): Promise<void> {
  await launchApp(page, 'internet-messaging');
  // The app reopens the last chat; go back to the inbox first.
  const backButton = page.locator('[data-app-instance]:not([hidden]) [aria-label="Quay lại danh sách chat"]');
  if (await backButton.count()) {
    await swipeRightBack(page);
    await expect(backButton).toHaveCount(0);
  }
  await activeEvidence(page).filter({ hasText: threadPreview }).first().click();
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: message }).first());
  await swipeUpHome(page);
}

async function openNotebook(page: Page): Promise<void> {
  await page.locator('[data-notebook-tab]').click();
  await expect(page.locator('[data-node-id]').first()).toBeVisible();
}

/** Waits until the camera flight ends (card box stops moving between frames). */
async function waitForCardToSettle(card: Locator): Promise<void> {
  let last = '';
  await expect.poll(async () => {
    const box = JSON.stringify(await card.boundingBox());
    const settled = box === last;
    last = box;
    return settled;
  }, { intervals: [100] }).toBe(true);
}

/**
 * Taps a corkboard card. The board is wider than the phone, so pan with the wheel
 * until the card is clearly on screen first.
 */
async function tapCard(page: Page, nodeId: string): Promise<void> {
  const vp = page.viewportSize();
  if (!vp) throw new Error('No viewport');
  const card = page.locator(`[data-node-id="${nodeId}"]`);
  // The board opens in wall view: a single tap on a card brings the board forward into focus view.
  if (await page.locator('[data-board-mode="wall"]').count()) {
    await card.click();
    await expect(page.locator('[data-board-mode="focus"]')).toBeVisible();
    await waitForCardToSettle(card);
  }
  const centerX = async (): Promise<number> => {
    const box = await card.boundingBox();
    if (!box) throw new Error(`Card ${nodeId} has no bounding box`);
    return box.x + box.width / 2;
  };
  const onScreen = (x: number): boolean => x > 80 && x < vp.width - 80;
  await page.mouse.move(vp.width / 2, vp.height / 2);
  for (let attempt = 0; attempt < 6 && !onScreen(await centerX()); attempt++) {
    const before = await centerX();
    await page.mouse.wheel(before - vp.width / 2, 0);
    await expect.poll(centerX).not.toBe(before);
  }
  // Tap 30% into the visible part of the card: strings pinned at the top-center can run down over
  // the card's middle, and the screen's left edge belongs to the swipe-back gesture.
  const box = await card.boundingBox();
  if (!box) throw new Error(`Card ${nodeId} has no bounding box`);
  const left = Math.max(box.x, 60);
  const right = Math.min(box.x + box.width, vp.width);
  await card.click({ position: { x: left + (right - left) * 0.3 - box.x, y: box.height / 2 } });
}

async function connectCards(page: Page, from: string, to: string): Promise<void> {
  await tapCard(page, from);
  await tapCard(page, to);
}

function keyProgress(page: Page): Locator {
  return page.locator('[aria-label^="Định vị bảng"]');
}

/** Notebook -> "ĐỐI CHẤT" -> pick suspect polaroid -> confirm. Leaves the interrogation dialog open. */
async function startConfrontation(page: Page, suspectId: string): Promise<Locator> {
  await page.getByRole('button', { name: /Đối chất/i }).click();
  const confirm = page.getByRole('dialog', { name: 'Chọn nghi phạm' });
  await expect(confirm).toBeVisible();
  await confirm.locator(`[data-suspect-polaroid="${suspectId}"]`).click();
  // Step 2 is a short "are you sure" box.
  const step2 = page.getByRole('alertdialog', { name: /^Đối chất / });
  await expect(step2).toBeVisible();
  await step2.getByRole('button', { name: /!/ }).click();
  const interrogation = page.getByRole('dialog', { name: /Đối chất · / });
  await expect(interrogation).toBeVisible();
  return interrogation;
}

async function choose(interrogation: Locator, choiceId: string): Promise<void> {
  const page = interrogation.page();
  // Cards ignore taps for a moment after they appear (double-tap guard).
  await page.waitForTimeout(500);
  await interrogation.locator(`[data-choice-id="${choiceId}"]`).click();
  if (!PENDING_CLIP_IDS.has(`${choiceId}_wife`)) {
    const wifeLine = interrogation.getByTestId('confrontation-wife-line');
    await expect(wifeLine).toBeVisible();
    await page.waitForTimeout(220);
    await wifeLine.click();
  }
  const husbandLine = interrogation.getByTestId('confrontation-husband-line');
  await expect(husbandLine).toBeVisible();
  await page.waitForTimeout(220);
  await husbandLine.click();
}

test.describe('Level 1 main game loop', () => {
  test('finds clues, pins and connects them, then accusing the culprit wins the confrontation', async ({ page }) => {
    // Six pins (two on one chat card) across four apps plus three board links: longer than the default budget.
    test.setTimeout(90_000);
    const errors = await startCleanPhone(page);
    const tab = page.locator('[data-notebook-tab]');

    // Find and pin the clues that carry the win through the real apps.
    await pinShopeeOrder(page);
    await expect(tab).toHaveAttribute('aria-label', /1 manh mối/);
    await pinGiftCard(page);
    await pinBankRows(page, ['COM NIEU PHO CO']);
    await pinKhoaCall(page);
    await pinMessage(page, 'Khoa BE', 'Ngày 15 này tròn 1 tháng');
    await pinMessage(page, 'Khoa BE', 'vẫn cơm niêu');
    await expect(tab).toHaveAttribute('aria-label', new RegExp(`${WIN_CLUE_COUNT} manh mối`));

    // Connect them on the evidence board: 3/3 key strings unlocks the strong beats.
    await openNotebook(page);
    await page.getByRole('button', { name: 'Xếp gọn' }).click();
    await expect(keyProgress(page)).toHaveAttribute('aria-label', /0\/3 mắt xích/);
    await connectCards(page, 'node_record_ecommerce_order', 'node_record_phone_call');
    await connectCards(page, 'node_record_gift_card', 'node_alias_01');
    // Start from the bank card: a second quick tap on the chat card would be a double tap.
    await connectCards(page, 'node_record_bank_receipt', 'node_alias_01');
    await expect(keyProgress(page)).toHaveAttribute('aria-label', /3\/3 mắt xích/);

    // Confront Thịnh and accuse the right person, backing each beat with its string.
    const interrogation = await startConfrontation(page, 'suspect_01');
    await choose(interrogation, 'choice_001');
    await choose(interrogation, 'choice_003');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toContainText(/là Hương bên Marketing/);
    await choose(interrogation, 'choice_006');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toContainText(/tròn một tháng làm chung dự án/);
    await choose(interrogation, 'choice_009');

    // Finale: the wife points again, then the single closing card opens.
    const closing = interrogation.locator('[data-choice-id="choice_012"]');
    await expect(page.locator('[data-cut-in="finale"]')).toBeVisible({ timeout: 15_000 });
    await expect(closing).toBeDisabled();
    await expect(page.locator('[data-cut-in="finale"]')).toHaveCount(0);
    await expect(interrogation.locator('[data-choice-id]')).toHaveCount(1);
    if (PENDING_CLIP_IDS.has('choice_012_husband')) {
      // Without voice the verdict lands at once and takes the husband's last line into its own panel.
      await page.waitForTimeout(500);
      await closing.click();
    } else {
      await choose(interrogation, 'choice_012');
    }
    await expect(interrogation.getByText(/không có lần sau/).filter({ visible: true }).first()).toBeVisible();

    // Win outcome: verdict roast, advance action, and no failure warning.
    await expect(interrogation.getByText(/Anh fix bug hay fix luôn lời khai/)).toBeVisible();
    // No phone notification may cover the verdict.
    const epilogue = page.getByRole('alert').filter({ hasText: 'Anh chan so em that a' });
    // The share card (US-017) does not exist yet, so its button must stay hidden.
    await expect(interrogation.getByRole('button', { name: /Tạo thẻ Roast/ })).toHaveCount(0);
    await expect(interrogation.getByRole('button', { name: /Qua màn/ })).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-return-investigate')).toHaveCount(0);

    // Winning unlocks Level 2 in saved progress.
    await expect.poll(async () => page.evaluate(() => {
      const raw = window.localStorage.getItem('detective:v3:jealous_wife:progress');
      return raw ? (JSON.parse(raw) as { unlockedLevel?: number }).unlockedLevel : undefined;
    })).toBe(2);

    // The hook into Level 2 waits until the player leaves the verdict, then goes away by itself.
    await expect(epilogue).toHaveCount(0);
    await interrogation.getByRole('button', { name: /Qua màn/ }).click();
    await expect(epilogue).toBeVisible();
    await expect(epilogue).toHaveCount(0, { timeout: 10_000 });

    expect(errors).toEqual([]);
  });

  test('accusing the wrong person fails the confrontation', async ({ page }) => {
    const errors = await startCleanPhone(page);

    // Pin only Lan Anh's call log row: a red herring that puts her on the suspect list.
    await launchApp(page, 'phone');
    await longPressAndPin(page, activeEvidence(page).filter({ hasText: 'Lan Anh Kế Toán' }).first());
    await swipeUpHome(page);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /1 manh mối/);

    await openNotebook(page);
    const interrogation = await startConfrontation(page, 'suspect_04');

    // A tap right as the cards appear (the second tap of a double tap) must not answer.
    await interrogation.locator('[data-choice-id="choice_001"]').click();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toHaveCount(0);
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    await choose(interrogation, 'choice_001');
    // Only Lan Anh is on the board, so the wife asks about Lan Anh and never mentions Khoa BE.
    await expect(interrogation.locator('[data-choice-id]')).toHaveCount(1);
    await choose(interrogation, 'choice_010');

    // Lose outcome: Thịnh deflects, only "return to investigation" is offered, no verdict roast.
    await expect(interrogation.getByTestId('confrontation-husband-line')).toContainText(/Lan Anh thu quỹ sinh nhật sếp/);
    await expect(interrogation.getByText('Đối chất hụt: khi thắng sẽ bị trừ sao.')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-failure-reason')).toContainText(/nhầm người/i);
    // The mistake is saved as soon as the run fails, so a reload cannot take it back.
    await expect.poll(() => page.evaluate(() =>
      (JSON.parse(window.localStorage.getItem('detective:v3:jealous_wife:session') ?? '{}') as { mistakes?: number })
        .mistakes)).toBe(1);
    await expect(interrogation.getByRole('button', { name: /Tạo thẻ Roast/ })).toHaveCount(0);
    await expect(interrogation.getByText(/Anh fix bug hay fix luôn lời khai/)).toHaveCount(0);

    // Retreating returns to the evidence board without counting it twice.
    await interrogation.getByTestId('confrontation-return-investigate').click();
    await expect(interrogation).toBeHidden();
    await expect(page.locator('[data-node-id]').first()).toBeVisible();

    // Losing must not unlock Level 2.
    const unlocked = await page.evaluate(() => {
      const raw = window.localStorage.getItem('detective:v3:jealous_wife:progress');
      return raw ? (JSON.parse(raw) as { unlockedLevel?: number }).unlockedLevel : undefined;
    });
    expect(unlocked ?? 1).toBe(1);

    expect(errors).toEqual([]);
  });
});
