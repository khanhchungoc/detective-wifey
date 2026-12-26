import { useCallback, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { FOLDER_TAB_H } from './FolderParts';

const OPEN_MS = 560;
/** Closing is faster than opening. */
const CLOSE_SPEED = 1.35;
const OPEN_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
/** The level tabs stay hidden behind the cover until this share of the opening has passed. */
const TABS_RISE_AT = 0.3;

const turned = (deg: number) => `perspective(1200px) rotateY(${deg}deg)`;

/** Screen position of the closed folder that the player tapped. */
export type FolderRect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

export interface FolderOpenPose {
  /** Shift and scale that put the open board exactly on the closed folder body. */
  board: { x: number; y: number; scaleX: number; scaleY: number };
  /** Cover box inside the scaled board. The inverse scale keeps the cover at its original size. */
  cover: { top: number; scaleX: number; scaleY: number };
}

/** Pure geometry: `stage` is the open folder with its tab row, `boardTop` is the height of that row. */
export function resolveFolderOpenPose(from: FolderRect, stage: FolderRect, boardTop: number): FolderOpenPose {
  const scaleX = from.width / stage.width;
  const scaleY = (from.height - FOLDER_TAB_H) / (stage.height - boardTop);
  return {
    board: {
      x: from.left - stage.left,
      y: from.top + FOLDER_TAB_H - stage.top - boardTop * scaleY,
      scaleX,
      scaleY,
    },
    cover: { top: boardTop - FOLDER_TAB_H / scaleY, scaleX: 1 / scaleX, scaleY: 1 / scaleY },
  };
}

interface FolderOpenParams {
  /** Null shows the folder already open, without motion. */
  from: FolderRect | null;
  reduced: boolean;
  /** True after the player asks to go back: the cover closes, then `onClosed` runs. */
  closing: boolean;
  onClosed: () => void;
  stageRef: RefObject<HTMLDivElement | null>;
  boardRef: RefObject<HTMLDivElement | null>;
  sheetsRef: RefObject<HTMLDivElement | null>;
}

/**
 * Opens the folder from the exact place where the player tapped it: the cover swings on its left
 * edge and stays open there, the board grows to its full size and the level tabs rise from behind
 * the cover. Closing plays the same motion backwards, also when the opening has not finished.
 * Transform and opacity only. The two sides of the cover swap at the half turn, when it is edge-on.
 * Do not use backface-visibility for that: Chromium then paints the paper too late. The styles in LevelStage are the open pose, so a finished opening is cancelled.
 * shortcut: closing aims at the tapped position, measure again if the window can resize in between.
 */
export function useFolderOpen(params: FolderOpenParams) {
  const { from, reduced, closing, onClosed, stageRef, boardRef, sheetsRef } = params;
  const coverRef = useRef<HTMLDivElement | null>(null);
  const frontRef = useRef<HTMLDivElement | null>(null);
  const insideRef = useRef<HTMLDivElement | null>(null);
  const animsRef = useRef<Animation[]>([]);

  const clear = useCallback(() => {
    animsRef.current.forEach((anim) => anim.cancel());
    animsRef.current = [];
  }, []);

  const build = useCallback((): Animation[] => {
    const stage = stageRef.current;
    const board = boardRef.current;
    const sheets = sheetsRef.current;
    const cover = coverRef.current;
    const front = frontRef.current;
    const inside = insideRef.current;
    if (reduced || !from || !stage || !board || !sheets || !cover || !front || !inside) return [];
    if (typeof cover.animate !== 'function') return [];

    const boardTop = board.offsetTop;
    const pose = resolveFolderOpenPose(from, stage.getBoundingClientRect(), boardTop);
    const sheet = sheets.firstElementChild as HTMLElement | null;
    const sheetTop = sheets.offsetTop + (sheet?.offsetTop ?? 0);
    const sheetHeight = sheet?.offsetHeight ?? 0;
    const frontTop = pose.cover.top - cover.offsetTop;

    front.style.width = `${from.width}px`;
    front.style.height = `${from.height}px`;
    front.style.transform = `translate(0px, ${frontTop}px) scale(${pose.cover.scaleX}, ${pose.cover.scaleY})`;

    const timing: KeyframeAnimationOptions = { duration: OPEN_MS, easing: OPEN_EASE, fill: 'both' };
    const { x, y, scaleX, scaleY } = pose.board;
    const anims = [
      cover.animate(
        [
          { transform: turned(0), opacity: 1 },
          { transform: turned(-90), opacity: 1, offset: 0.5 },
          { transform: turned(-90), opacity: 0, offset: 0.5 },
          { transform: turned(-180), opacity: 0 },
        ],
        timing,
      ),
      inside.animate(
        [
          { transform: turned(180), opacity: 0 },
          { transform: turned(90), opacity: 0, offset: 0.5 },
          { transform: turned(90), opacity: 1, offset: 0.5 },
          { transform: turned(0), opacity: 1 },
        ],
        timing,
      ),
      stage.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})` },
          { transform: 'translate(0px, 0px) scale(1, 1)' },
        ],
        timing,
      ),
    ];
    if (sheetHeight > 0) {
      // Squash from the bottom edge until the tab tops sit just below the top of the cover.
      const hidden = `scaleY(${(sheetHeight - (boardTop - sheetTop) - 4) / sheetHeight})`;
      anims.push(
        sheets.animate(
          [
            { transform: hidden, transformOrigin: 'center bottom' },
            { transform: hidden, transformOrigin: 'center bottom', offset: TABS_RISE_AT },
            { transform: 'scaleY(1)', transformOrigin: 'center bottom' },
          ],
          timing,
        ),
      );
    }
    return anims;
  }, [from, reduced, stageRef, boardRef, sheetsRef]);

  // Before the first paint, so the closed folder never jumps.
  useLayoutEffect(() => {
    animsRef.current = build();
    if (animsRef.current[0]) animsRef.current[0].onfinish = clear;
    return clear;
  }, [build, clear]);

  useLayoutEffect(() => {
    if (!closing) return;
    if (animsRef.current.length === 0) {
      animsRef.current = build();
      animsRef.current.forEach((anim) => {
        anim.currentTime = OPEN_MS;
      });
    }
    const [swing] = animsRef.current;
    if (!swing) {
      onClosed();
      return;
    }
    swing.onfinish = onClosed;
    animsRef.current.forEach((anim) => {
      anim.playbackRate = -CLOSE_SPEED;
      anim.play();
    });
  }, [closing, build, onClosed]);

  return { coverRef, frontRef, insideRef };
}
