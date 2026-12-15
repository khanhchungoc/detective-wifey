import type { HusbandProfile, LevelCardItem } from '../../../shared/contracts/game-flow';
import {
  DRAG_START_PX,
  FLICK_VELOCITY_PX_S,
  PAGE_TURN_RATIO,
  applyRubberBand,
  clampPageIndex,
  resolvePagerTarget,
} from '../../../shared/gestures/useCoverFlowPager';

export {
  DRAG_START_PX,
  FLICK_VELOCITY_PX_S,
  PAGE_TURN_RATIO,
  applyRubberBand,
  clampPageIndex,
  resolvePagerTarget,
};

export const SELECT_DEBOUNCE_MS = 400;
export const LOCKED_LEVEL_FEEDBACK =
  'Bạn cần vượt qua màn chơi trước để mở khóa màn này';

export function resolveInitialHusbandIndex(
  husbands: HusbandProfile[],
  initialHusbandId?: string,
): number {
  if (husbands.length === 0 || !initialHusbandId) return 0;
  const idx = husbands.findIndex((h) => h.husbandId === initialHusbandId);
  return idx >= 0 ? idx : 0;
}

/** Opens on Màn 0 if unplayed; otherwise opens on the highest unlocked playable case. */
export function resolveDefaultLevelIndex(
  levels: LevelCardItem[],
  options?: { level0Played?: boolean },
): number {
  const guideIdx = levels.findIndex(
    (lvl) => (lvl.isGuide || lvl.levelNumber === 0) && lvl.unlocked && !lvl.comingSoon,
  );
  const hasPlayedHigherLevel = levels.some(
    (lvl) => lvl.levelNumber > 0 && (lvl.bestStars ?? 0) > 0,
  );
  const guidePlayed =
    options?.level0Played ??
    ((guideIdx >= 0 && (levels[guideIdx].bestStars ?? 0) > 0) || hasPlayedHigherLevel);

  if (guideIdx >= 0 && !guidePlayed) {
    return guideIdx;
  }

  let best = -1;
  levels.forEach((lvl, idx) => {
    if (lvl.isGuide || !lvl.unlocked) return;
    if (best < 0 || lvl.levelNumber > levels[best].levelNumber) best = idx;
  });
  if (best >= 0) return best;
  const firstPlayable = levels.findIndex((lvl) => !lvl.isGuide);
  return firstPlayable >= 0 ? firstPlayable : 0;
}

export function canStartLevel(level: LevelCardItem): boolean {
  return level.unlocked && !level.comingSoon;
}

export function evaluateLevelCardClick(
  level: LevelCardItem,
  husbandComingSoon: boolean,
  lastSelectTimestamp: number,
  now: number,
  debounceMs: number = SELECT_DEBOUNCE_MS,
): { action: 'select' | 'locked' | 'ignore'; feedback: string | null } {
  if (husbandComingSoon || level.comingSoon) {
    return { action: 'ignore', feedback: null };
  }
  if (!level.unlocked) {
    return { action: 'locked', feedback: LOCKED_LEVEL_FEEDBACK };
  }
  if (now - lastSelectTimestamp < debounceMs) {
    return { action: 'ignore', feedback: null };
  }
  return { action: 'select', feedback: null };
}

export const STACK_ACTIVE_Z = 30;
export const STACK_BACK_BASE_Z = 20;
export const STACK_MAX_Z_OFFSET = 15;
export const STACK_MAX_DEPTH = 3;
export const STACK_Y_STEP_PX = 2;
export const STACK_SCALE_STEP = 0.014;
export const STACK_SHADE_STEP = 0.06;

export interface SheetRestPose {
  zIndex: number;
  y: number;
  scale: number;
  shade: number;
}

/**
 * Physical manila-folder stack depth: active sheet sits in front (z 30, y 0, scale 1);
 * deeper sheets sit behind in distance order with subtle offset, scale, and ink shade.
 */
export function resolveSheetRestPose(index: number, activeIndex: number): SheetRestPose {
  const dist = Math.abs(index - activeIndex);
  if (dist === 0) {
    return { zIndex: STACK_ACTIVE_Z, y: 0, scale: 1, shade: 0 };
  }
  const depth = Math.min(dist, STACK_MAX_DEPTH);
  return {
    zIndex: STACK_BACK_BASE_Z - Math.min(dist, STACK_MAX_Z_OFFSET),
    y: depth * STACK_Y_STEP_PX,
    scale: 1 - depth * STACK_SCALE_STEP,
    shade: depth * STACK_SHADE_STEP,
  };
}
