import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { loadCaseByLevel } from '../features/case-runtime';
import type { AppId } from '../shared/contracts/app-contracts';
import { isOwnFile, levelMediaUrls, prefetchLevelMedia } from './levelMedia';

const fromDisk = (async (url: string) => url.endsWith('manifest.json')
  ? new Response(readFileSync(`public/${url.slice(2)}`))
  : new Response('x')) as typeof fetch;

const enabled = (level: number) => {
  const config = loadCaseByLevel(level);
  const ids = (config.activeAppIds ?? []).flatMap(id => id === 'comms' ? ['phone', 'messages'] : [id])
    .filter(id => !(config.grayedOutAppIds ?? []).includes(id as AppId)) as AppId[];
  return { config, ids };
};
const mediaOf = (level: number) => {
  const { config, ids } = enabled(level);
  return levelMediaUrls(config, ids, fromDisk);
};

describe('level media list', () => {
  it('keeps built asset URLs of this origin and drops other hosts', () => {
    const origin = 'https://game.test';
    expect(isOwnFile('https://game.test/play/assets/a.webp', origin)).toBe(true);
    expect(isOwnFile('./audio/intro/level_00/a.mp3', origin)).toBe(true);
    expect(isOwnFile('https://elsewhere.test/a.webp', origin)).toBe(false);
    expect(isOwnFile('//elsewhere.test/a.webp', origin)).toBe(false);
    expect(isOwnFile('data:image/svg+xml,x', origin)).toBe(false);
  });

  it('holds only the voices and pictures of the entered level', async () => {
    const level0 = await mediaOf(0);
    const voices = level0.filter(url => url.endsWith('.mp3'));
    expect(voices.length).toBeGreaterThan(0);
    expect(voices.every(url => /\/(level_00|shared)\//.test(url))).toBe(true);
    expect(level0.some(url => url.includes('photos-level0-cafe'))).toBe(true);
    expect(level0.some(url => /luxury-watch|family-meal|\.mp4|shopoo/.test(url))).toBe(false);

    const level3 = await mediaOf(3);
    expect(level3.some(url => url.endsWith('.mp4'))).toBe(true);
    expect(level3.some(url => url.includes('photos-level2-luxury-watch'))).toBe(true);
    // Level 3 continues the same phone, so it shows the earlier chat pictures too.
    expect(level3.some(url => url.includes('family-meal'))).toBe(true);
    expect(level3.some(url => url.includes('audio/') && /level_0[012]/.test(url))).toBe(false);
  });

  it('lists the chat picture and avatars before any voice clip', async () => {
    const level0 = await mediaOf(0);
    const firstVoice = level0.findIndex(url => url.endsWith('.mp3'));
    const lastPicture = level0.reduce((last, url, i) => (/\.(webp|png|jpe?g|svg)$/.test(url) ? i : last), -1);
    expect(level0.findIndex(url => url.includes('l0-photo-laptop-reflection'))).toBeGreaterThanOrEqual(0);
    expect(lastPicture).toBeLessThan(firstVoice);
  });

  it('downloads each file once and retries a failed one', async () => {
    const { config, ids } = enabled(0);
    let fail = true;
    const load = vi.fn(async (url: string) => {
      if (url.includes('photos-level0-cafe') && fail) throw new Error('offline');
      return fromDisk(url);
    }) as unknown as typeof fetch;
    const calls = () => vi.mocked(load).mock.calls.map(([url]) => String(url)).filter(url => !url.endsWith('manifest.json'));
    await prefetchLevelMedia(config, ids, load);
    const first = calls().length;
    fail = false;
    await prefetchLevelMedia(config, ids, load);
    expect(calls().slice(first)).toEqual([expect.stringContaining('photos-level0-cafe')]);
  });
});
