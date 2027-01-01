import gatherMore from '../content/gatherMore.json';

/** Voice folders by case ID. Level data registers them (`meta.voicePack`); the players read them. */
export const introAudioDirs: Record<string, string> = {};
export const confrontationAudioDirs: Record<string, string> = {
  // Lines that every level shares.
  [gatherMore.audioKey]: `./audio/confrontation/${gatherMore.audioKey}`,
};

export function registerVoicePack(caseId: string, pack: string): void {
  introAudioDirs[caseId] = `./audio/intro/${pack}`;
  confrontationAudioDirs[caseId] = `./audio/confrontation/${pack}`;
}
