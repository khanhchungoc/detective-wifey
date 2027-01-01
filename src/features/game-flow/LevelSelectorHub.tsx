import React, { useCallback, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { playSfx } from '../../shared/audio/gameAudio';
import { IoChevronBackOutline, IoTrashOutline } from 'react-icons/io5';
import { clearSavedData } from '../../shared/data/clearSavedData';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import type { HusbandProfile, LevelCardItem } from '../../shared/contracts/game-flow';
import { InkFilterDefs } from './case-files/FolderParts';
import { HusbandStage } from './case-files/HusbandStage';
import { LevelStage } from './case-files/LevelStage';
import { CTA_SECONDARY } from './case-files/ctaStyles';
import type { FolderRect } from './case-files/useFolderOpen';
import { MuteToggle } from './MuteToggle';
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
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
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
    playSfx('folder');
    setOpenFrom(folderRect);
    setStage('levels');
  }, [activeHusband]);
  const closeFolder = useCallback(() => {
    playSfx('folder');
    setClosing(true);
  }, []);
  const showHusband = useCallback((index: number) => {
    playSfx('folder');
    setHusbandIndex(index);
  }, []);
  const showHusbands = useCallback(() => {
    setClosing(false);
    setStage('husbands');
  }, []);

  // Nothing writes a save on this screen or on page hide, so the removed data stays removed.
  // The reload drops the state in memory and opens the title screen.
  const clearAndReload = () => {
    clearSavedData();
    window.location.reload();
  };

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
            <button type="button" onClick={closeFolder} className={`${CTA_SECONDARY} justify-self-start whitespace-nowrap !pl-2 !pr-3 [@media(max-width:374px)]:!pr-2`}>
              <IoChevronBackOutline aria-hidden="true" className="h-5 w-5" />
              {/* Arrow only on narrow phones, so the title stays clear of the two buttons on the right. */}
              <span className="[@media(max-width:374px)]:sr-only">Đổi hồ sơ</span>
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <h1 className="text-ios-headline font-semibold leading-tight text-game-text">Hồ sơ vụ án</h1>

          <div className="col-start-3 flex items-center gap-2 justify-self-end">
            {stage === 'levels' && (
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                aria-label="Xoá dữ liệu"
                className="touch-target-min inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-dossier text-game-text-secondary transition-[transform,color,background-color] hover:bg-game-elevated hover:text-game-crimson active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
              >
                <IoTrashOutline aria-hidden="true" className="h-5 w-5" />
              </button>
            )}
            {onToggleMute && <MuteToggle isMuted={isMuted} onToggle={onToggleMute} />}
          </div>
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
            onIndexChange={showHusband}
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
      <ConfirmDialog
        isOpen={clearConfirmOpen}
        title="Xoá dữ liệu?"
        message="Xoá tiến trình của tất cả hồ sơ? Không khôi phục được."
        stayLabel="Huỷ"
        confirmLabel="Xoá"
        onStay={() => setClearConfirmOpen(false)}
        onConfirm={clearAndReload}
      />
    </div>
  );
};
