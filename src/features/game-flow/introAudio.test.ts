import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import level00Meta from '../../data/cases/husband_01/level_00/meta.json';
import level01Meta from '../../data/cases/husband_01/level_01/meta.json';
import level03Meta from '../../data/cases/husband_01/level_03/meta.json';
import { getIntroAudioDir, hasIntroAudioManifest } from './introAudio';
import '../../data/cases';

interface IntroManifest {
  caseId: string;
  levelNumber: number;
  totalClips: number;
  expectedClips: number;
  items: Array<{
    id: string;
    file: string;
    beatId: string;
    speaker: 'husband' | 'wife';
    durationSec: number;
    bytes: number;
    sourceText: string;
    preSfxUrl?: string;
  }>;
}

function assertIntroManifestMatches(
  caseId: string,
  levelNumber: number,
  audioDirRelative: string,
  expectedBeats: ReadonlyArray<{ beatId: string; speakerRole: string; line: string }>,
): IntroManifest {
  const audioDir = join(process.cwd(), audioDirRelative);
  const manifestPath = join(audioDir, 'manifest.json');
  expect(existsSync(manifestPath)).toBe(true);

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as IntroManifest;
  expect(manifest.caseId).toBe(caseId);
  expect(manifest.levelNumber).toBe(levelNumber);
  expect(manifest.totalClips).toBe(expectedBeats.length);
  expect(manifest.expectedClips).toBe(expectedBeats.length);
  expect(manifest.items).toHaveLength(expectedBeats.length);

  for (const beat of expectedBeats) {
    const item = manifest.items.find((entry) => entry.beatId === beat.beatId);
    expect(item).toBeDefined();
    expect(item!.speaker).toBe(beat.speakerRole);
    expect(item!.sourceText).toBe(beat.line);
    expect(item!.durationSec).toBeGreaterThan(0.5);

    const clipPath = join(audioDir, item!.file);
    expect(existsSync(clipPath)).toBe(true);
    const buf = readFileSync(clipPath);
    expect(item!.file).toMatch(/\.mp3$/);
    expect(buf.readUInt16BE(0) & 0xffe0).toBe(0xffe0); // MP3 frame marker
    expect(buf.length).toBe(item!.bytes);
  }
  return manifest;
}

describe('introAudio', () => {
  it('registers level 0, 1 and 3 intro audio manifest directories', () => {
    expect(getIntroAudioDir('case_00')).toBe('./audio/intro/level_00');
    expect(hasIntroAudioManifest('case_01')).toBe(true);
    expect(getIntroAudioDir('case_01')).toBe('./audio/intro/level_01');
    expect(hasIntroAudioManifest('case_03')).toBe(true);
    expect(getIntroAudioDir('case_03')).toBe('./audio/intro/level_03');
    expect(hasIntroAudioManifest('case_02')).toBe(false);
    expect(hasIntroAudioManifest('case_99')).toBe(false);
    expect(getIntroAudioDir('case_99')).toBeNull();
  });

  it('has valid clips and manifest matching level_00 introBeats', () => {
    assertIntroManifestMatches('case_00', 0, 'public/audio/intro/level_00', level00Meta.briefing.introBeats);
  });

  it('has valid wav files and manifest matching level_01 introBeats', () => {
    assertIntroManifestMatches('case_01', 1, 'public/audio/intro/level_01', level01Meta.briefing.introBeats);
  });

  it('has valid wav files, manifest, and pre-roll lock SFX matching level_03 introBeats', () => {
    const manifest = assertIntroManifestMatches('case_03', 3, 'public/audio/intro/level_03', level03Meta.briefing.introBeats);
    const beat1 = manifest.items.find((item) => item.beatId === 'intro_l3_1');
    expect(beat1?.preSfxUrl).toBe('./audio/sfx/lock_open_01.ogg');
  });

  it('has valid lock_open_01.ogg real CC0 SFX asset', () => {
    const sfxPath = join(process.cwd(), 'public/audio/sfx/lock_open_01.ogg');
    expect(existsSync(sfxPath)).toBe(true);
    const buf = readFileSync(sfxPath);
    expect(buf.toString('ascii', 0, 4)).toBe('OggS');
    expect(buf.length).toBeGreaterThan(1000);
  });
});
