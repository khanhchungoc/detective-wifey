/**
 * Faces of the screens before the phone (husband folder, level select, intro, briefing). A face
 * downloads only when text first uses it, so without this it changes the text after the screen is up.
 */
const CASE_FILE_FACES = [
  '400 14px "IBM Plex Mono"',
  '700 14px "Bitter"',
  '800 14px "Bitter"',
  '400 14px "Shantell Sans"',
  '500 14px "Shantell Sans"',
  '600 14px "Shantell Sans"',
];
/** Only for devices without an Apple system font: they draw the plain text in Inter. */
const INTER_FACES = ['400 14px "Inter"', '500 14px "Inter"', '600 14px "Inter"', '700 14px "Inter"'];
/** Latin and Vietnamese letters, so that both subsets download. */
const SAMPLE = 'Hồ sơ ăâđêôơư';

export async function loadStartupFonts(fonts: FontFaceSet = document.fonts): Promise<void> {
  await fonts.ready;
  const usesInter = [...fonts].some(face => face.family.includes('Inter') && face.status === 'loaded');
  await Promise.all([...CASE_FILE_FACES, ...(usesInter ? INTER_FACES : [])].map(face => fonts.load(face, SAMPLE)));
}
