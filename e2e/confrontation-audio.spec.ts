import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  activeEvidence,
  collectErrors,
  launchApp,
  longPressAndPin,
  readPendingClipIds,
  openLevelToLockscreen,
  swipeUpHome,
  unlockBySwipeUp,
} from './helpers/phone';

function createTestWavBuffer(durationSec: number, leadingSilenceSec = 0): Buffer {
  const sampleRate = 8000;
  const sampleCount = Math.max(1, Math.round(sampleRate * durationSec));
  const silenceSamples = Math.round(sampleRate * leadingSilenceSec);
  const dataBytes = sampleCount * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = silenceSamples; i < sampleCount; i += 1) {
    const val = Math.round(Math.sin((2 * Math.PI * 330 * i) / sampleRate) * 12000);
    buf.writeInt16LE(val, 44 + i * 2);
  }
  return buf;
}

async function seedLevel2UnlockedAndStart(page: Page): Promise<string[]> {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    if (!window.sessionStorage.getItem('e2e:l2-seeded')) {
      window.localStorage.clear();
      window.localStorage.setItem(
        'detective:v3:jealous_wife:progress',
        JSON.stringify({
          schemaVersion: 3,
          unlockedHusbandId: 'husband_01',
          unlockedLevel: 3,
          bestStarRatings: { case_01: 3 },
          earnedWifeTitles: ['Nữ thám tử ghen tuông'],
          audioMutePreference: false,
        }),
      );
      window.sessionStorage.setItem('e2e:l2-seeded', '1');
    }
  });

  await openLevelToLockscreen(page, 'case_03');
  await unlockBySwipeUp(page);
  await expect(page.locator('.phone-shell')).toBeVisible();

  await launchApp(page, 'phone');
  await page.getByRole('button', { name: 'Tất cả', exact: true }).click();
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: '0909 888 999' }).first());
  await swipeUpHome(page);

  // A red herring shows only while its evidence is pinned.
  await launchApp(page, 'banking');
  await page.getByRole('button', { name: 'Tài khoản & Thẻ', exact: true }).click();
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: 'NGOC BICH HONG' }).first());
  await swipeUpHome(page);

  await page.locator('[data-notebook-tab]').click();
  await expect(page.locator('[data-node-id]').first()).toBeVisible();
  return errors;
}

async function enterConfrontation(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /Đối chất/i }).click();
  const picker = page.getByRole('dialog', { name: 'Chọn nghi phạm' });
  await expect(picker).toBeVisible();
  await picker.locator('[data-suspect-polaroid="suspect_01"]').click();
  const confirm = page.getByRole('alertdialog', { name: /^Đối chất / });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: /!/ }).click();
  const interrogation = page.getByRole('dialog', { name: /Đối chất · / });
  await expect(interrogation).toBeVisible();
  return interrogation;
}

test.describe('Level 3 Confrontation Audio & Text Sync', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('plays wife choice audio before triggering husband audio, syncs text past 1600ms, gates choices, and handles missing clips + mute', async ({ page }) => {
    const wifeOpeningWav = createTestWavBuffer(2.4, 0.7);
    const shortWav = createTestWavBuffer(0.65);
    const requestedClips: string[] = [];

    await page.route('**/audio/confrontation/level_03/manifest.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caseId: 'case_03',
          levelNumber: 3,
          items: [
            { id: 'l3_choice_001_wife', file: 'l3_choice_001_wife.wav', durationSec: 2.4, speaker: 'wife', choiceId: 'l3_choice_001', variant: 'default' },
            { id: 'l3_choice_001_husband', file: 'l3_choice_001_husband.wav', durationSec: 0.65, speaker: 'husband', choiceId: 'l3_choice_001', variant: 'default' },
            // Intentionally omit l3_choice_004_husband_false in this mocked manifest to verify graceful typewriter fallback when a clip is absent.
            { id: 'l3_choice_004_wife', file: 'l3_choice_004_wife.wav', durationSec: 0.65, speaker: 'wife', choiceId: 'l3_choice_004', variant: 'red_herring' },
          ],
        }),
      });
    });

    await page.route('**/audio/confrontation/level_03/*.wav', async (route) => {
      const file = route.request().url().split('/').pop() ?? '';
      requestedClips.push(file);
      await route.fulfill({
        status: 200,
        contentType: 'audio/wav',
        body: file === 'l3_choice_001_wife.wav' ? wifeOpeningWav : shortWav,
      });
    });

    const errors = await seedLevel2UnlockedAndStart(page);
    const interrogation = await enterConfrontation(page);

    // Selecting opening choice starts Wife's line & audio immediately while hiding Husband reply.
    await page.waitForTimeout(500); // double-tap guard
    await interrogation.locator('[data-choice-id="l3_choice_001"]').click();
    const wifeLine = interrogation.getByTestId('confrontation-wife-line');
    await expect(wifeLine).toBeVisible();
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);
    await expect(interrogation.locator('[data-choice-id="l3_choice_003"]')).toBeDisabled();

    // Past the old 1600ms typewriter cap, Wife audio (2.4s) is still playing so Husband must NOT trigger yet.
    await page.waitForTimeout(1650);
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // After Wife's 2.4s audio ends, a pause of 1.2 s comes before Husband's audio & text start.
    await expect(wifeLine).toHaveAttribute('data-typing', 'false');
    const wifeDoneAt = Date.now();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
    expect(Date.now() - wifeDoneAt).toBeGreaterThan(900);
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toHaveCount(0);

    const beat1RedHerring = interrogation.locator('[data-choice-id="l3_choice_004"]');
    await expect(beat1RedHerring).toBeEnabled();
    expect(requestedClips).toContain('l3_choice_001_wife.wav');
    expect(requestedClips).toContain('l3_choice_001_husband.wav');

    // Mute toggle persists preference cleanly.
    const muteBtn = interrogation.getByRole('button', { name: 'Tắt âm thanh' });
    await muteBtn.click();
    await expect(interrogation.getByRole('button', { name: 'Bật âm thanh' })).toHaveAttribute('aria-pressed', 'true');

    // Selecting choice whose husband clip is missing plays wife audio then falls back to typewriter without any 404.
    await page.waitForTimeout(500); // double-tap guard
    await beat1RedHerring.click();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-return-investigate')).toBeEnabled();

    expect(requestedClips).toContain('l3_choice_004_wife.wav');
    expect(requestedClips).not.toContain('l3_choice_004_husband_false.wav');
    expect(errors).toEqual([]);
  });

  test('loads real Level 3 WAV files with zero console or 404 errors and supports tap-to-skip progression', async ({ page }) => {
    const manifestPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_03/manifest.json') && res.status() === 200,
    );
    const wifeWavPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_03/l3_choice_001_wife.mp3') && res.status() === 200,
    );
    // A line that waits for its recording has no clip to load.
    const husbandWavPromise = readPendingClipIds('level_03').has('l3_choice_001_husband')
      ? Promise.resolve()
      : page.waitForResponse(
        res => res.url().includes('/audio/confrontation/level_03/l3_choice_001_husband.mp3') && res.status() === 200,
      );

    const errors = await seedLevel2UnlockedAndStart(page);
    const interrogation = await enterConfrontation(page);

    await manifestPromise;
    await wifeWavPromise;
    await husbandWavPromise;

    await page.waitForTimeout(500); // double-tap guard
    await interrogation.locator('[data-choice-id="l3_choice_001"]').click();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // Explicit tap past the skip guard skips Wife audio and starts Husband turn.
    await page.waitForTimeout(240);
    await interrogation.getByTestId('confrontation-wife-line').click();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();

    // Explicit tap skips Husband audio and unlocks Beat 1 choices.
    await page.waitForTimeout(240);
    await interrogation.getByTestId('confrontation-husband-line').click();
    await expect(interrogation.locator('[data-choice-id="l3_choice_003"]')).toBeEnabled();

    expect(errors).toEqual([]);
  });

  test('plays newly added real WAVs l3_choice_010_husband_false and l3_choice_011_husband_false with zero console errors', async ({ page }) => {
    // Nine answers across two runs: longer than the default budget.
    test.setTimeout(60_000);
    const errors = collectErrors(page);
    const pendingClipIds = readPendingClipIds('level_03');
    await page.addInitScript(() => {
      if (!window.sessionStorage.getItem('e2e:l2-beat3-seeded')) {
        window.localStorage.clear();
        window.localStorage.setItem(
          'detective:v3:jealous_wife:progress',
          JSON.stringify({
            schemaVersion: 3,
            unlockedHusbandId: 'husband_01',
            unlockedLevel: 3,
            bestStarRatings: { case_01: 3 },
            earnedWifeTitles: ['Nữ thám tử ghen tuông'],
            audioMutePreference: false,
          }),
        );
        const taggedSuspects = [
          {
            suspectId: 'tag_zola_oanh',
            displayName: '0909 888 999',
            sourceApp: 'internet-messaging',
            timestamp: 1,
            conversationId: 'thread_l3_oanh',
            messages: [{ recordId: 'msg_l3_oanh_04', text: 'Em về tới nơi chưa? Chiếc hồi chiều đeo hợp với em lắm.' }],
            evidence: { caseId: 'case_03', recordId: 'thread_l3_oanh', conversationId: 'thread_l3_oanh', clueRefId: 'CLUE-ZOLA-12', title: '0909 888 999', snippet: 'tài khoản phụ' },
          },
          {
            suspectId: 'tag_email',
            displayName: 'Hợp đồng An Phát',
            sourceApp: 'email',
            timestamp: 2,
            evidence: { caseId: 'case_03', recordId: 'email_l3_01', clueRefId: 'CLUE-MAIL-01', title: 'Hợp đồng bảo trì VIP HĐ-AP-2027-8386 - An Phát Holdings', snippet: 'STK 1903 8866 5522' },
          },
          {
            suspectId: 'tag_sub_account',
            displayName: 'Thẻ phụ Techcornbank',
            sourceApp: 'banking',
            timestamp: 3,
            evidence: { caseId: 'case_03', recordId: 'sub_account_02', clueRefId: 'CLUE-BANK-08', title: 'Thẻ phụ Techcornbank (1903 8866 5522)', snippet: '+42.000.000đ' },
          },
          {
            suspectId: 'tag_watch',
            displayName: 'IMG_9805.HEIC',
            sourceApp: 'photos',
            timestamp: 4,
            evidence: { caseId: 'case_03', recordId: 'photo_l3_watch_purchase', clueRefId: 'CLUE-PHOT-WATCH-L3', title: 'IMG_9805.HEIC', snippet: '18.500.000đ' },
          },
          {
            suspectId: 'tag_laptop',
            displayName: 'Trang Bịp',
            sourceApp: 'internet-messaging',
            timestamp: 5,
            conversationId: 'thread_l3_laptop',
            messages: [{ recordId: 'msg_l3_lap_01', text: 'Cần ny 500 tỷ' }],
            evidence: { caseId: 'case_03', recordId: 'msg_l3_lap_01', conversationId: 'thread_l3_laptop', title: 'Trang Bịp', snippet: 'Cần ny 500 tỷ' },
          },
        ];
        window.localStorage.setItem(
          'detective:v3:jealous_wife:session',
          JSON.stringify({
            schemaVersion: 3,
            gameId: 'jealous_wife',
            caseId: 'case_03',
            levelNumber: 3,
            activeApp: 'home',
            suspicionStrikes: 4,
            taggedSuspects,
            unlockedChallenges: [],
            elapsedSeconds: 10,
            lastSavedAt: Date.now(),
          }),
        );
        window.localStorage.setItem(
          'detective:v3:case_03:corkboard_state',
          JSON.stringify({
            placedNodes: [
              { nodeId: 'node_l3_zola_oanh', type: 'alias', label: '0909 888 999', x: 100, y: 100, sourceAppId: 'internet-messaging', clueRefId: 'CLUE-ZOLA-12' },
              { nodeId: 'node_l3_email_contract', type: 'bridge_id', label: 'HĐ-AP-2027-8386', x: 400, y: 100, sourceAppId: 'email', clueRefId: 'CLUE-MAIL-01' },
              { nodeId: 'node_l3_sub_account', type: 'record_clue', label: 'Thẻ phụ', x: 700, y: 100, sourceAppId: 'banking', clueRefId: 'CLUE-BANK-08' },
              { nodeId: 'node_l3_photo_watch', type: 'record_clue', label: 'Ảnh đồng hồ', x: 100, y: 400, sourceAppId: 'photos', clueRefId: 'CLUE-PHOT-WATCH-L3' },
            ],
            edges: [
              { edgeId: 'edge_l3_sg1_mask', sourceNodeId: 'node_l3_zola_oanh', targetNodeId: 'node_l3_email_contract', relationship: 'bridges_identity', isCanonical: true, isSmokingGun: true },
              { edgeId: 'edge_l3_sg2_subaccount', sourceNodeId: 'node_l3_email_contract', targetNodeId: 'node_l3_sub_account', relationship: 'bridges_identity', isCanonical: true, isSmokingGun: true },
              { edgeId: 'edge_l3_sg3_gift', sourceNodeId: 'node_l3_photo_watch', targetNodeId: 'node_l3_zola_oanh', relationship: 'contradicts_alibi', isCanonical: true, isSmokingGun: true },
            ],
          }),
        );
        window.sessionStorage.setItem('e2e:l2-beat3-seeded', '1');
      }
    });

    const wav010Promise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_03/l3_choice_010_husband_false.mp3') && res.status() === 200,
    );
    const wav011Promise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_03/l3_choice_011_husband_false.mp3') && res.status() === 200,
    );

    await page.goto('/');
    await page.getByRole('button', { name: /Tiếp tục · Màn 3/ }).click();
    await expect(page.locator('.phone-shell')).toBeVisible();

    const advanceChoice = async (interrogation: Locator, choiceId: string) => {
      await page.waitForTimeout(500); // double-tap guard
      await interrogation.locator(`[data-choice-id="${choiceId}"]`).click();
      if (!pendingClipIds.has(`${choiceId}_wife`)) {
        await expect(interrogation.getByTestId('confrontation-wife-line')).toBeVisible();
        await page.waitForTimeout(220);
        await interrogation.getByTestId('confrontation-wife-line').click();
      }
      await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
      await page.waitForTimeout(220);
      await interrogation.getByTestId('confrontation-husband-line').click();
    };

    // 1) Reach Beat 4 and verify real l3_choice_011_husband_false.mp3 plays & finishes.
    await page.locator('[data-notebook-tab]').click();
    await expect(page.locator('[data-node-id]').first()).toBeVisible();
    let interrogation = await enterConfrontation(page);

    await advanceChoice(interrogation, 'l3_choice_001');
    await advanceChoice(interrogation, 'l3_choice_003');
    await advanceChoice(interrogation, 'l3_choice_006');
    await advanceChoice(interrogation, 'l3_choice_009');

    await wav011Promise;
    await advanceChoice(interrogation, 'l3_choice_011');
    await expect(interrogation.getByTestId('confrontation-return-investigate')).toBeEnabled();
    await interrogation.getByTestId('confrontation-return-investigate').click();
    await expect(interrogation).toBeHidden();

    // 2) Re-enter confrontation to Beat 3 and verify real l3_choice_010_husband_false.mp3 plays & finishes.
    interrogation = await enterConfrontation(page);
    await advanceChoice(interrogation, 'l3_choice_001');
    await advanceChoice(interrogation, 'l3_choice_003');
    await advanceChoice(interrogation, 'l3_choice_006');

    await wav010Promise;
    await advanceChoice(interrogation, 'l3_choice_010');
    await expect(interrogation.getByTestId('confrontation-return-investigate')).toBeEnabled();

    expect(errors).toEqual([]);
  });

  test('loads real Level 1 WAV files and sequences wife audio before husband audio with zero console errors', async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      if (!window.sessionStorage.getItem('e2e:l1-audio-seeded')) {
        window.localStorage.clear();
        window.sessionStorage.setItem('e2e:l1-audio-seeded', '1');
      }
    });

    const manifestPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_01/manifest.json') && res.status() === 200,
    );
    const wifeWavPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_01/choice_001_wife.mp3') && res.status() === 200,
    );
    const husbandWavPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_01/choice_001_husband.mp3') && res.status() === 200,
    );

    await openLevelToLockscreen(page, 'case_01');
    await unlockBySwipeUp(page);
    await expect(page.locator('.phone-shell')).toBeVisible();

    await launchApp(page, 'ecommerce');
    await page.getByRole('button', { name: 'Tôi', exact: true }).click();
    await page.getByRole('button', { name: 'Tất cả đơn' }).click();
    await longPressAndPin(page, activeEvidence(page).filter({ hasText: 'Set váy lụa công sở' }).first());
    await swipeUpHome(page);

    await page.locator('[data-notebook-tab]').click();
    await expect(page.locator('[data-node-id]').first()).toBeVisible();

    const interrogation = await enterConfrontation(page);
    await manifestPromise;
    await wifeWavPromise;
    await husbandWavPromise;

    await page.waitForTimeout(500); // double-tap guard
    await interrogation.locator('[data-choice-id="choice_001"]').click();
    const wifeLine = interrogation.getByTestId('confrontation-wife-line');
    await expect(wifeLine).toBeVisible();
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // Past 1600ms, choice_001_wife.mp3 (8.79s) is still playing so Husband must NOT trigger yet.
    await page.waitForTimeout(1650);
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // Tap to skip Wife -> Husband line & audio starts.
    await wifeLine.click();
    const husbandLine = interrogation.getByTestId('confrontation-husband-line');
    await expect(husbandLine).toBeVisible();

    await page.waitForTimeout(240);
    await husbandLine.click();
    await expect(interrogation.locator('[data-choice-id="choice_003"]')).toBeEnabled();

    expect(errors).toEqual([]);
  });
});
