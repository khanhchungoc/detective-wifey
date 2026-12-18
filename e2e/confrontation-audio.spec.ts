import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  activeEvidence,
  collectErrors,
  launchApp,
  longPressAndPin,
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
        'detective:v2:jealous_wife:progress',
        JSON.stringify({
          schemaVersion: 2,
          unlockedHusbandId: 'husband_01',
          unlockedLevel: 2,
          bestStarRatings: { case_01: 3 },
          earnedWifeTitles: ['Nữ thám tử ghen tuông'],
          audioMutePreference: false,
        }),
      );
      window.sessionStorage.setItem('e2e:l2-seeded', '1');
    }
  });

  await openLevelToLockscreen(page, 'case_02');
  await unlockBySwipeUp(page);
  await expect(page.locator('.phone-shell')).toBeVisible();

  await launchApp(page, 'phone');
  await longPressAndPin(page, activeEvidence(page).filter({ hasText: '0909 888 999' }).first());
  await swipeUpHome(page);

  await page.locator('[data-notebook-tab]').click();
  await expect(page.locator('[data-node-id]').first()).toBeVisible();
  return errors;
}

async function enterLevel2Confrontation(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /Đối chất/i }).click();
  const picker = page.getByRole('dialog', { name: 'Chọn nghi phạm' });
  await expect(picker).toBeVisible();
  await picker.locator('[data-suspect-polaroid="suspect_01"]').click();
  const confirm = page.getByRole('dialog', { name: 'Xác nhận đối chất' });
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: /!/ }).click();
  const interrogation = page.getByRole('dialog', { name: /Đối chất · / });
  await expect(interrogation).toBeVisible();
  return interrogation;
}

test.describe('Level 2 Confrontation Audio & Text Sync', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('plays wife choice audio before triggering husband audio, syncs text past 1600ms, gates choices, and handles missing clips + mute', async ({ page }) => {
    const wifeOpeningWav = createTestWavBuffer(2.4, 0.7);
    const shortWav = createTestWavBuffer(0.65);
    const requestedClips: string[] = [];

    await page.route('**/audio/confrontation/level_02/manifest.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          caseId: 'case_02',
          levelNumber: 2,
          items: [
            { id: 'l2_choice_001_wife', file: 'l2_choice_001_wife.wav', durationSec: 2.4, speaker: 'wife', choiceId: 'l2_choice_001', variant: 'default' },
            { id: 'l2_choice_001_husband', file: 'l2_choice_001_husband.wav', durationSec: 0.65, speaker: 'husband', choiceId: 'l2_choice_001', variant: 'default' },
            // Intentionally omit l2_choice_004_husband_false to verify missing-clip typewriter fallback with zero 404 errors.
            { id: 'l2_choice_004_wife', file: 'l2_choice_004_wife.wav', durationSec: 0.65, speaker: 'wife', choiceId: 'l2_choice_004', variant: 'red_herring' },
          ],
        }),
      });
    });

    await page.route('**/audio/confrontation/level_02/*.wav', async (route) => {
      const file = route.request().url().split('/').pop() ?? '';
      requestedClips.push(file);
      await route.fulfill({
        status: 200,
        contentType: 'audio/wav',
        body: file === 'l2_choice_001_wife.wav' ? wifeOpeningWav : shortWav,
      });
    });

    const errors = await seedLevel2UnlockedAndStart(page);
    const interrogation = await enterLevel2Confrontation(page);

    // Selecting opening choice starts Wife's line & audio immediately while hiding Husband reply.
    await interrogation.locator('[data-choice-id="l2_choice_001"]').click();
    const wifeLine = interrogation.getByTestId('confrontation-wife-line');
    await expect(wifeLine).toBeVisible();
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);
    await expect(interrogation.locator('[data-choice-id="l2_choice_003"]')).toBeDisabled();

    // Past the old 1600ms typewriter cap, Wife audio (2.4s) is still playing so Husband must NOT trigger yet.
    await page.waitForTimeout(1650);
    await expect(wifeLine).toHaveAttribute('data-typing', 'true');
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // After Wife's 2.4s audio ends naturally, Husband's audio & text start, then Beat 1 choices unlock.
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toHaveCount(0);

    const beat1RedHerring = interrogation.locator('[data-choice-id="l2_choice_004"]');
    await expect(beat1RedHerring).toBeEnabled();
    expect(requestedClips).toContain('l2_choice_001_wife.wav');
    expect(requestedClips).toContain('l2_choice_001_husband.wav');

    // Mute toggle persists preference cleanly.
    const muteBtn = interrogation.getByRole('button', { name: 'Tắt âm thanh' });
    await muteBtn.click();
    await expect(interrogation.getByRole('button', { name: 'Bật âm thanh' })).toHaveAttribute('aria-pressed', 'true');

    // Selecting choice whose husband clip is missing plays wife audio then falls back to typewriter without any 404.
    await beat1RedHerring.click();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-return-investigate')).toBeEnabled();

    expect(requestedClips).toContain('l2_choice_004_wife.wav');
    expect(requestedClips).not.toContain('l2_choice_004_husband_false.wav');
    expect(errors).toEqual([]);
  });

  test('loads real Level 2 WAV files with zero console or 404 errors and supports tap-to-skip progression', async ({ page }) => {
    const manifestPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_02/manifest.json') && res.status() === 200,
    );
    const wifeWavPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_02/l2_choice_001_wife.wav') && res.status() === 200,
    );
    const husbandWavPromise = page.waitForResponse(
      res => res.url().includes('/audio/confrontation/level_02/l2_choice_001_husband.wav') && res.status() === 200,
    );

    const errors = await seedLevel2UnlockedAndStart(page);
    const interrogation = await enterLevel2Confrontation(page);

    await manifestPromise;
    await wifeWavPromise;
    await husbandWavPromise;

    await interrogation.locator('[data-choice-id="l2_choice_001"]').click();
    await expect(interrogation.getByTestId('confrontation-wife-line')).toBeVisible();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toHaveCount(0);

    // Explicit tap past the skip guard skips Wife audio and starts Husband turn.
    await page.waitForTimeout(240);
    await interrogation.getByTestId('confrontation-wife-line').click();
    await expect(interrogation.getByTestId('confrontation-husband-line')).toBeVisible();

    // Explicit tap skips Husband audio and unlocks Beat 1 choices.
    await page.waitForTimeout(240);
    await interrogation.getByTestId('confrontation-husband-line').click();
    await expect(interrogation.locator('[data-choice-id="l2_choice_003"]')).toBeEnabled();

    expect(errors).toEqual([]);
  });
});
