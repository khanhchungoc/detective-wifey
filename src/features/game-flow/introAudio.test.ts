import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import level01Meta from '../../data/cases/husband_01/level_01/meta.json';
import level02Meta from '../../data/cases/husband_01/level_02/meta.json';
import { getIntroAudioDir, hasIntroAudioManifest } from './introAudio';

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
  }>;
}

function assertIntroManifestMatches(
  caseId: string,
  levelNumber: number,
  audioDirRelative: string,
  expectedBeats: ReadonlyArray<{ beatId: string; speakerRole: string; line: string }>,
) {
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
    expect(item!.durationSec).toBeGreaterThan(1);

    const wavPath = join(audioDir, item!.file);
    expect(existsSync(wavPath)).toBe(true);
    const buf = readFileSync(wavPath);
    expect(buf.toString('ascii', 0, 4)).toBe('RIFF');
    expect(buf.toString('ascii', 8, 12)).toBe('WAVE');
    expect(buf.length).toBe(item!.bytes);
  }
}

describe('introAudio', () => {
  it('registers level 1 and level 2 intro audio manifest directories', () => {
    expect(hasIntroAudioManifest('case_01')).toBe(true);
    expect(getIntroAudioDir('case_01')).toBe('./audio/intro/level_01');
    expect(hasIntroAudioManifest('case_02')).toBe(true);
    expect(getIntroAudioDir('case_02')).toBe('./audio/intro/level_02');
    expect(hasIntroAudioManifest('case_99')).toBe(false);
    expect(getIntroAudioDir('case_99')).toBeNull();
  });

  it('has valid wav files and manifest matching level_01 introBeats', () => {
    assertIntroManifestMatches('case_01', 1, 'public/audio/intro/level_01', level01Meta.briefing.introBeats);
  });

  it('has valid wav files and manifest matching level_02 introBeats', () => {
    assertIntroManifestMatches('case_02', 2, 'public/audio/intro/level_02', level02Meta.briefing.introBeats);
  });
});
