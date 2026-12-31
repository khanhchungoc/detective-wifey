import chalkboardBoardUrl from './assets/chalkboard-board.webp';
import detectiveOfficeWallDesktopUrl from './assets/detective-office-wall-desktop.webp';
import detectiveOfficeWallUrl from './assets/detective-office-wall.webp';
import { HUSBAND_COMIC_ASSETS } from './components/HusbandCharacterImage';

/** Pictures of the board and the confrontation, part of every level's download. */
export const NOTEBOOK_MEDIA: readonly string[] = [
  chalkboardBoardUrl, detectiveOfficeWallUrl, detectiveOfficeWallDesktopUrl, ...Object.values(HUSBAND_COMIC_ASSETS),
];
