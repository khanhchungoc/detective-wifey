import React from 'react';
import {
  IoArrowUndoOutline,
  IoCheckmarkCircle,
  IoCloseOutline,
  IoCutOutline,
  IoGridOutline,
} from 'react-icons/io5';
import type { UndoAction } from '../types';

export interface NotebookOverlayControlsProps {
  placedCount: number;
  verifiedKeyCount: number;
  requiredKeyCount: number;
  activeUndo: UndoAction | null;
  isPairing: boolean;
  isStringSelected: boolean;
  onCancelPairing: () => void;
  onCutString: () => void;
  onClearString: () => void;
  onCenterCluster: () => void;
  onClose: () => void;
  onAutoArrange: () => void;
  onOpenConfrontation: () => void;
  onPauseUndoTimer: () => void;
  onResumeUndoTimer: () => void;
  onExecuteUndo: () => void;
}

const BAR_BUTTON =
  'flex h-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-ios-footnote font-semibold transition-[transform,opacity] duration-100 active:scale-[0.97] active:opacity-75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-paper motion-reduce:transition-none';
const BAR_PRIMARY = `${BAR_BUTTON} bg-game-crimson-deep text-white`;

/** Two push pins joined by a slack red investigation string. */
const PinAndString: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 16" className="h-4 w-6 shrink-0 text-game-crimson" fill="none">
    <path d="M5 5Q11 16 19 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="5" cy="5" r="3.5" fill="currentColor" />
    <circle cx="19" cy="9" r="3.5" fill="currentColor" />
  </svg>
);

export const NotebookOverlayControls: React.FC<NotebookOverlayControlsProps> = ({
  placedCount,
  verifiedKeyCount,
  requiredKeyCount,
  activeUndo,
  isPairing,
  isStringSelected,
  onCancelPairing,
  onCutString,
  onClearString,
  onCenterCluster,
  onClose,
  onAutoArrange,
  onOpenConfrontation,
  onPauseUndoTimer,
  onResumeUndoTimer,
  onExecuteUndo,
}) => {
  const isReady = requiredKeyCount > 0 && verifiedKeyCount >= requiredKeyCount;

  return (
    <>
      {/* One slim bar holds every control, so the rest of the screen belongs to the board.
          Its left part changes with the task; Đối chất and close never move away. */}
      <div
        className="corkboard-control-dock absolute inset-x-3 z-20 mx-auto flex max-w-[480px] items-center gap-1 rounded-xl border border-game-paper/15 bg-game-backdrop/95 p-1 font-sans text-game-paper shadow-lg"
        style={{ bottom: 'max(8px, var(--phone-system-bottom, 12px))' }}
      >
        {isPairing ? (
          <>
            <span role="status" className="min-w-0 flex-1 truncate pl-2 text-ios-footnote">Chạm thẻ thứ hai</span>
            <button type="button" onClick={onCancelPairing} className={BAR_BUTTON}>Huỷ</button>
          </>
        ) : isStringSelected ? (
          <>
            <span role="status" className="sr-only">Đã chọn sợi dây</span>
            <button type="button" onClick={onClearString} className={BAR_BUTTON}>Bỏ chọn</button>
            <button type="button" onClick={onCutString} className={BAR_BUTTON}>
              <IoCutOutline className="h-4 w-4" aria-hidden="true" /> Cắt dây
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onCenterCluster}
              aria-label={`Định vị bảng: ${placedCount} manh mối, ${verifiedKeyCount}/${requiredKeyCount} mắt xích quan trọng`}
              title="Định vị các manh mối trên bảng"
              className={`${BAR_BUTTON} tabular-nums`}
            >
              <PinAndString />
              {verifiedKeyCount}/{requiredKeyCount}
            </button>
            <button type="button" onClick={onAutoArrange} title="Xếp gọn các manh mối" className={BAR_BUTTON}>
              <IoGridOutline className="h-4 w-4" aria-hidden="true" />
              Xếp gọn
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onOpenConfrontation}
          aria-label={isReady ? 'Đối chất - đủ chứng cứ' : 'Đối chất'}
          data-ready={isReady || undefined}
          className={`${BAR_PRIMARY} ${isPairing ? '' : 'min-w-0 flex-1'}`}
        >
          {isReady && <IoCheckmarkCircle className="h-4 w-4" aria-hidden="true" />}
          Đối chất
        </button>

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
          className={`${BAR_BUTTON} corkboard-close w-11 !px-0`}
        >
          <IoCloseOutline className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {/* Undo slip */}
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
          <span className="relative truncate text-ios-footnote font-medium">
            {activeUndo.message}
          </span>
          <button
            type="button"
            onClick={onExecuteUndo}
            className="relative flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-game-crimson-deep px-3 font-sans text-ios-footnote font-semibold text-white transition-transform duration-100 active:scale-[0.97] active:opacity-75 motion-reduce:transition-none"
          >
            <IoArrowUndoOutline className="h-4 w-4" aria-hidden="true" />
            <span>Hoàn tác</span>
          </button>
        </div>
      )}
    </>
  );
};
