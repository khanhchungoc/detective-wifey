import React, { useCallback, useRef, useState } from 'react';
import type { HusbandProfile, LevelCardItem } from '../../../shared/contracts/game-flow';
import { playSfx } from '../../../shared/audio/gameAudio';
import { PaperSurface, husbandFolderClipStyle, paperEdgeMaskStyle } from './FolderParts';
import { HusbandFolderFront } from './HusbandFolder';
import { LevelTab } from './LevelTab';
import { LevelFile } from './LevelFile';
import {
  SELECT_DEBOUNCE_MS,
  evaluateLevelCardClick,
  resolveDefaultLevelIndex,
  resolveSheetRestPose,
} from './pagerLogic';
import { useBinder } from './useBinder';
import { useFolderOpen, type FolderRect } from './useFolderOpen';

const COVER_BOX = 'pointer-events-none absolute bottom-0 top-[calc(3rem-30px)] z-50 w-full';

interface LevelStageProps {
  husband: HusbandProfile;
  husbandIndex?: number;
  levels: LevelCardItem[];
  ongoingCaseId?: string;
  level0Played?: boolean;
  reduced: boolean;
  /** Position of the tapped folder. The opening starts there. Without it, the folder shows already open. */
  openFrom?: FolderRect | null;
  /** True after the player asks to change the file: the cover closes, then `onClosed` runs. */
  closing?: boolean;
  onClosed: () => void;
  onSelectLevel: (level: LevelCardItem) => void;
  /** Test seam: starting file index. Defaults to unplayed Màn 0 or highest unlocked case. */
  initialIndex?: number;
}

export const LevelStage: React.FC<LevelStageProps> = ({
  husband,
  husbandIndex = 0,
  levels,
  ongoingCaseId,
  level0Played,
  reduced,
  openFrom = null,
  closing = false,
  onClosed,
  onSelectLevel,
  initialIndex,
}) => {
  const [index, setIndex] = useState(
    () => initialIndex ?? resolveDefaultLevelIndex(levels, { level0Played }),
  );
  const [lockedFeedback, setLockedFeedback] = useState<string | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const lastSelectAtRef = useRef(-SELECT_DEBOUNCE_MS);

  const handleIndexChange = useCallback((next: number) => {
    playSfx('folder');
    setIndex(next);
    setLockedFeedback(null);
    setShakingId(null);
  }, []);

  const binder = useBinder({ index, total: levels.length, reduced, onIndexChange: handleIndexChange });
  const { coverRef, frontRef, insideRef } = useFolderOpen({
    from: openFrom,
    reduced,
    closing,
    onClosed,
    stageRef,
    boardRef,
    sheetsRef: binder.surfaceRef,
  });

  const handleLevelAction = useCallback(
    (level: LevelCardItem) => {
      const now = Date.now();
      const result = evaluateLevelCardClick(
        level,
        Boolean(husband.comingSoon),
        lastSelectAtRef.current,
        now,
      );
      if (result.action === 'locked') {
        setLockedFeedback(result.feedback);
        if (!reduced) setShakingId(level.caseId);
        return;
      }
      if (result.action === 'select') {
        lastSelectAtRef.current = now;
        setLockedFeedback(null);
        onSelectLevel(level);
      }
    },
    [husband.comingSoon, onSelectLevel, reduced],
  );

  return (
    <section aria-label="Danh sách màn chơi" inert={closing} className="flex min-h-0 w-full flex-1 flex-col pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1.25rem))]">
      {/*
        Stacking: the static back board sits at z-10;
        the stack layer above it holds the tab hit targets and the sheets. Every sheet and its
        matching transparent tab button share the same per-sheet zIndex (active = 30, behind = 20 - dist),
        and the folder cover sits at z-50.
      */}
      <div ref={stageRef} style={{ transformOrigin: '0 0' }} className="relative ml-6 mr-2 min-h-0 flex-1">
        {/* Soft ambient shadow behind the masked kraft folder board without per-frame filter cost. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[2px] bottom-[2px] top-[50px] z-10 rounded-[4px] shadow-[0_18px_32px_-12px_rgba(0,0,0,0.75)]"
        />
        <div
          ref={boardRef}
          style={paperEdgeMaskStyle(0)}
          className="absolute inset-x-0 bottom-0 top-12 z-10 rounded-[4px] bg-game-kraft"
        >
          <PaperSurface />
        </div>

        <div className="pointer-events-none absolute inset-0 z-40">
          <div role="tablist" aria-label="Danh sách màn" className="pointer-events-none absolute inset-x-3 top-0 z-40 h-16">
            {levels.map((level, idx) => (
              <LevelTab
                key={level.caseId}
                level={level}
                index={idx}
                total={levels.length}
                selected={idx === index}
                zIndex={resolveSheetRestPose(idx, index).zIndex}
                onSelect={() => binder.goTo(idx)}
              />
            ))}
          </div>

          <div
            ref={binder.surfaceRef}
            {...binder.handlers}
            style={{ touchAction: 'none' }}
            className="pointer-events-auto absolute inset-x-3 bottom-3 top-16 overflow-visible"
          >
            {levels.map((level, idx) => (
              <LevelFile
                key={level.caseId}
                level={level}
                subjectPortraitUrl={husband.portraitUrl}
                index={idx}
                total={levels.length}
                isActive={idx === index}
                isOngoing={Boolean(ongoingCaseId && level.caseId === ongoingCaseId)}
                restPose={resolveSheetRestPose(idx, index)}
                sheetRef={binder.registerSheet(idx)}
                lockedFeedback={idx === index ? lockedFeedback : null}
                isShaking={shakingId === level.caseId}
                onShakeDone={() => setShakingId(null)}
                onFileTap={() => {
                  if (binder.consumeDragClick()) return;
                  if (!level.unlocked && !level.isGuide) handleLevelAction(level);
                }}
                onStart={() => handleLevelAction(level)}
              />
            ))}
          </div>
        </div>

        {/*
          The cover, hinged on the left edge of the board. Its two sides are separate layers that
          useFolderOpen turns together. At rest the inside lies open in the left margin. Top edge: board top minus tab (3rem - 30px).
        */}
        <div
          ref={coverRef}
          aria-hidden="true"
          style={{ opacity: 0, transformOrigin: 'left center' }}
          className={`${COVER_BOX} left-0`}
        >
          {openFrom && (
            <div ref={frontRef} data-folder-cover="true" style={{ transformOrigin: '0 0' }} className="absolute left-0 top-0">
              <HusbandFolderFront husband={husband} index={husbandIndex} />
            </div>
          )}
        </div>
        <div
          ref={insideRef}
          aria-hidden="true"
          data-folder-inside="true"
          style={{ transformOrigin: 'right center' }}
          className={`${COVER_BOX} right-full`}
        >
          {/* Paper fold across the hinge: it covers the slit between the two rough edges. */}
          <span className="absolute -right-2 bottom-[3px] top-[33px] w-4 bg-game-kraft bg-gradient-to-r from-game-ink/20 via-game-ink/40 to-transparent" />
          <div style={{ ...husbandFolderClipStyle(husbandIndex), transform: 'scaleX(-1)' }} className="absolute inset-0 bg-game-manila">
            <PaperSurface />
            <span className="absolute inset-0 bg-gradient-to-r from-game-ink/40 via-game-ink/10 via-[8%] to-game-ink/10" />
          </div>
        </div>
      </div>
    </section>
  );
};
