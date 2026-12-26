import React, { useCallback, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { IoChevronBackOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';
import type { HusbandProfile, LevelCardItem } from '../../shared/contracts/game-flow';
import { InkFilterDefs } from './case-files/FolderParts';
import { HusbandStage } from './case-files/HusbandStage';
import { LevelStage } from './case-files/LevelStage';
import { CTA_SECONDARY } from './case-files/ctaStyles';
import type { FolderRect } from './case-files/useFolderOpen';
import { clampPageIndex, resolveInitialHusbandIndex } from './case-files/pagerLogic';

export {
  DRAG_START_PX,
  FLICK_VELOCITY_PX_S,
  LOCKED_LEVEL_FEEDBACK,
  PAGE_TURN_RATIO,
  SELECT_DEBOUNCE_MS,
  applyRubberBand,
  canStartLevel,
  clampPageIndex,
  evaluateLevelCardClick,
  resolveDefaultLevelIndex,
  resolveInitialHusbandIndex,
  resolvePagerTarget,
} from './case-files/pagerLogic';

export interface LevelSelectorHubProps {
  husbands: HusbandProfile[];
  levels: LevelCardItem[];
  initialHusbandId?: string;
  ongoingCaseId?: string;
  level0Played?: boolean;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onSelectLevel: (level: LevelCardItem) => void;
}

type SelectorStage = 'husbands' | 'levels';

export const LevelSelectorHub: React.FC<LevelSelectorHubProps> = ({
  husbands,
  levels,
  initialHusbandId,
  ongoingCaseId,
  level0Played,
  isMuted = false,
  onToggleMute,
  onSelectLevel,
}) => {
  const reduced = Boolean(useReducedMotion());
  const [stage, setStage] = useState<SelectorStage>('husbands');
  const [closing, setClosing] = useState(false);
  const [openFrom, setOpenFrom] = useState<FolderRect | null>(null);
  const [husbandIndex, setHusbandIndex] = useState(() =>
    resolveInitialHusbandIndex(husbands, initialHusbandId),
  );

  const safeIndex = clampPageIndex(husbandIndex, husbands.length);
  const activeHusband = husbands[safeIndex] ?? null;

  const husbandLevels = useMemo(() => {
    if (!activeHusband) return [];
    return levels
      .filter((lvl) => lvl.husbandId === activeHusband.husbandId)
      .sort((a, b) => a.levelNumber - b.levelNumber);
  }, [levels, activeHusband]);

  const openFolder = useCallback((folderRect: FolderRect) => {
    if (!activeHusband || activeHusband.comingSoon) return;
    setOpenFrom(folderRect);
    setStage('levels');
  }, [activeHusband]);
  const closeFolder = useCallback(() => setClosing(true), []);
  const showHusbands = useCallback(() => {
    setClosing(false);
    setStage('husbands');
  }, []);

  return (
    <div
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-game-canvas font-sans text-game-text"
      data-screen="level-selector-hub"
      data-selector-stage={stage}
    >
      <InkFilterDefs />
      <header className="w-full shrink-0 border-b border-white/10 bg-game-backdrop">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 md:px-8">
          {stage === 'levels' ? (
            <button type="button" onClick={closeFolder} className={`${CTA_SECONDARY} justify-self-start whitespace-nowrap !pl-2 !pr-3`}>
              <IoChevronBackOutline aria-hidden="true" className="h-5 w-5" />
              Đổi hồ sơ
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <h1 className="text-ios-headline font-semibold leading-tight text-game-text">Hồ sơ vụ án</h1>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              aria-pressed={isMuted}
              className="touch-target-min inline-flex shrink-0 justify-self-end items-center justify-center rounded-xl border border-white/10 bg-game-dossier text-game-text-secondary transition-[transform,color,background-color] hover:bg-game-elevated hover:text-game-text active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
            >
              {isMuted ? (
                <IoVolumeMuteOutline className="h-5 w-5" />
              ) : (
                <IoVolumeHighOutline className="h-5 w-5 text-game-text" />
              )}
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
        {/*
          Plain swap, no AnimatePresence: a fade-out then fade-in between stages exposed the dark
          canvas for ~240ms (the black screen). LevelStage draws the same closed folder at the tapped
          position and opens it there, so there is never an empty frame or a jump.
        */}
        {stage === 'husbands' || !activeHusband ? (
          <HusbandStage
            key="husbands"
            husbands={husbands}
            activeIndex={safeIndex}
            reduced={reduced}
            onIndexChange={setHusbandIndex}
            onOpen={openFolder}
          />
        ) : (
          <LevelStage
            key="levels"
            husband={activeHusband}
            husbandIndex={safeIndex}
            openFrom={openFrom}
            closing={closing}
            onClosed={showHusbands}
            levels={husbandLevels}
            ongoingCaseId={ongoingCaseId}
            level0Played={level0Played}
            reduced={reduced}
            onSelectLevel={onSelectLevel}
          />
        )}
      </div>
    </div>
  );
};
