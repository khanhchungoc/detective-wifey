import { SpeechAudioPlayer } from '../../shared/audio/speechAudioPlayer';

const INTRO_AUDIO_DIRS: Readonly<Record<string, string>> = {
  case_01: './audio/intro/level_01',
  case_02: './audio/intro/level_02',
};

export function hasIntroAudioManifest(caseId: string): boolean {
  return Boolean(INTRO_AUDIO_DIRS[caseId]);
}

export function getIntroAudioDir(caseId: string): string | null {
  return INTRO_AUDIO_DIRS[caseId] ?? null;
}

export const introAudioPlayer = new SpeechAudioPlayer(INTRO_AUDIO_DIRS);
