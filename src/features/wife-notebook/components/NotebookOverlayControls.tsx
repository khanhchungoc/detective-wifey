import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  IoCloseOutline,
  IoGridOutline,
  IoArrowUndoOutline,
  IoFlashlightOutline,
} from 'react-icons/io5';
import { PaperSurface } from '../../../shared/ui/DossierFolderParts';
import { POP, REDUCED_FADE } from '../confrontationMotion';
import type { UndoAction } from '../types';

export interface NotebookOverlayControlsProps {
  placedCount: number;
  verifiedKeyCount: number;
  requiredKeyCount: number;
  activeUndo: UndoAction | null;
  onCenterCluster: () => void;
  onClose: () => void;
  onAutoArrange: () => void;
  onOpenConfrontation: () => void;
  onPauseUndoTimer: () => void;
  onResumeUndoTimer: () => void;
  onExecuteUndo: () => void;
}

/** Shared shape of the paper and brass tabs: flat print colors, a hard bottom edge, no glow. */
const TAB_CLASS =
  'pointer-events-auto relative flex h-11 shrink-0 items-center justify-center rounded-b-sm rounded-t-lg border-b-4 shadow-md transition-transform duration-100 active:scale-[0.97] active:opacity-75 cursor-pointer touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-paper motion-reduce:transition-none';

/** Two push pins joined by a slack red investigation string. */
const PinAndString: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 16" className="h-4 w-6 shrink-0 text-game-crimson-deep" fill="none">
    <path d="M5 5Q11 16 19 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="5" cy="5" r="3.5" fill="currentColor" />
    <circle cx="19" cy="9" r="3.5" fill="currentColor" />
    <circle cx="4" cy="4" r="1" className="fill-game-paper" />
    <circle cx="18" cy="8" r="1" className="fill-game-paper" />
  </svg>
);

export const NotebookOverlayControls: React.FC<NotebookOverlayControlsProps> = ({
  placedCount,
  verifiedKeyCount,
  requiredKeyCount,
  activeUndo,
  onCenterCluster,
  onClose,
  onAutoArrange,
  onOpenConfrontation,
  onPauseUndoTimer,
  onResumeUndoTimer,
  onExecuteUndo,
}) => {
  const reducedMotion = useReducedMotion();
  const isReady = requiredKeyCount > 0 && verifiedKeyCount >= requiredKeyCount;

  return (
    <>
      {/* Top-right paper label strip with the case tally */}
      <button
        type="button"
        onClick={onCenterCluster}
        aria-label={`Định vị bảng: ${placedCount} manh mối, ${verifiedKeyCount}/${requiredKeyCount} mắt xích quan trọng`}
        title="Định vị các manh mối trên bảng"
        style={{ top: 'calc(max(6px, var(--phone-system-top, 59px)) + 6px)' }}
        className="corkboard-stats-overlay absolute right-3 z-20 flex min-h-11 rotate-1 cursor-pointer items-center rounded-[2px] border border-game-manila-edge bg-game-label-strip px-3 text-game-ink shadow-md transition-transform duration-100 active:scale-[0.97] active:opacity-75 motion-reduce:transition-none"
      >
        <PaperSurface worn={false} />
        <span className="relative flex items-center gap-2 whitespace-nowrap font-sans text-ios-caption-1 font-semibold tabular-nums">
          <span>{placedCount} manh mối</span>
          <PinAndString />
          <span>{verifiedKeyCount}/{requiredKeyCount} mắt xích</span>
        </span>
      </button>

      {/* Split bottom dock: case tools (left) and close (right) */}
      <div
        className="corkboard-control-dock pointer-events-none absolute inset-x-3 z-20 flex items-end justify-between gap-2"
        style={{ bottom: 'max(14px, var(--phone-system-bottom, 18px))' }}
      >
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={onAutoArrange}
            aria-label="Xếp gọn"
            title="Xếp gọn"
            className={`${TAB_CLASS} gap-1.5 border-game-manila-edge bg-game-tape px-3 text-game-ink`}
          >
            <IoGridOutline className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap font-sans text-ios-caption-1 font-semibold">Xếp gọn</span>
          </button>

          <button
            type="button"
            onClick={onOpenConfrontation}
            aria-label={isReady ? 'Đối chất - đủ chứng cứ' : 'Đối chất'}
            data-ready={isReady || undefined}
            className={`${TAB_CLASS} gap-2 border-black/40 bg-game-crimson-deep px-4 text-white`}
          >
            <IoFlashlightOutline className="h-4 w-4" aria-hidden="true" />
            <span className="whitespace-nowrap font-sans text-ios-footnote font-bold uppercase tracking-wide">
              Đối chất
            </span>
            {isReady && (
              <motion.span
                aria-hidden="true"
                initial={reducedMotion ? { opacity: 0, rotate: -6 } : { opacity: 0, scale: 1.5, rotate: -6 }}
                animate={reducedMotion ? { opacity: 1, rotate: -6 } : { opacity: 1, scale: 1, rotate: -6 }}
                transition={reducedMotion ? REDUCED_FADE : POP}
                className="pointer-events-none absolute -top-4 left-1/2 -ml-12 w-24 whitespace-nowrap rounded-sm border-2 border-game-crimson-deep bg-game-paper py-0.5 text-center font-dossier text-ios-caption-2 font-extrabold uppercase text-game-crimson-deep shadow-md"
              >
                Đủ chứng cứ
              </motion.span>
            )}
          </button>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            // Keep left-edge swipe-back and bottom swipe-home from intercepting taps on the close button.
            e.stopPropagation();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Đóng sổ tay của vợ"
          title="Đóng sổ tay"
          className={`${TAB_CLASS} corkboard-close w-11 border-game-manila-edge bg-game-manila text-game-ink`}
        >
          <IoCloseOutline className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {/* Undo paper slip */}
      {activeUndo && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-4 right-4 z-50 flex animate-fadeIn items-center justify-between gap-3 rounded-[2px] border border-game-paper-border bg-game-paper px-4 py-2 text-game-ink shadow-2xl motion-reduce:animate-none sm:absolute sm:left-1/2 sm:right-auto sm:w-[360px] sm:-translate-x-1/2"
          onMouseEnter={onPauseUndoTimer}
          onMouseLeave={onResumeUndoTimer}
          onFocus={onPauseUndoTimer}
          onBlur={onResumeUndoTimer}
        >
          <PaperSurface worn={false} />
          <span aria-hidden="true" className="absolute -top-2 left-8 h-4 w-12 -rotate-3 bg-game-tape/70" />
          <span className="relative truncate text-ios-footnote font-medium">
            {activeUndo.message}
          </span>
          <button
            type="button"
            onClick={onExecuteUndo}
            className="relative flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-sm border-b-4 border-black/40 bg-game-crimson-deep px-3 font-sans text-ios-caption-1 font-bold uppercase text-white transition-transform duration-100 active:scale-[0.97] active:opacity-75 motion-reduce:transition-none"
          >
            <IoArrowUndoOutline className="h-4 w-4" aria-hidden="true" />
            <span>Hoàn tác</span>
          </button>
        </div>
      )}
    </>
  );
};
