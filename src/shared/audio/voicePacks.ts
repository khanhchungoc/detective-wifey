/** Voice folders by case ID. Level data registers them (`meta.voicePack`); the players read them. */
export const introAudioDirs: Record<string, string> = {};
export const confrontationAudioDirs: Record<string, string> = {};

export function registerVoicePack(caseId: string, pack: string): void {
  introAudioDirs[caseId] = `./audio/intro/${pack}`;
  confrontationAudioDirs[caseId] = `./audio/confrontation/${pack}`;
}
