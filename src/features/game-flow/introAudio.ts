import { SpeechAudioPlayer } from '../../shared/audio/speechAudioPlayer';
import { introAudioDirs } from '../../shared/audio/voicePacks';

export function hasIntroAudioManifest(caseId: string): boolean {
  return Boolean(introAudioDirs[caseId]);
}

export function getIntroAudioDir(caseId: string): string | null {
  return introAudioDirs[caseId] ?? null;
}

export const introAudioPlayer = new SpeechAudioPlayer(introAudioDirs);
