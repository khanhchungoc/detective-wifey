import React from 'react';
import {
  IoArrowUndoOutline,
  IoCheckmarkCircle,
  IoCloseOutline,
  IoCutOutline,
  IoGridOutline,
} from 'react-icons/io5';
import type { BoardNotice, UndoAction } from '../types';

export interface NotebookOverlayControlsProps {
  placedCount: number;
  verifiedKeyCount: number;
  requiredKeyCount: number;
  activeUndo: UndoAction | null;
  notice?: BoardNotice | null;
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

/** 40px visible height with a 48px touch area. */
const TOUCH =
  'relative flex h-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 whitespace-nowrap text-ios-footnote before:absolute before:-inset-y-1 before:inset-x-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-paper';
const PILL_BUTTON = `${TOUCH} min-w-11 px-3 transition-opacity active:opacity-60`;
const FLOATING = 'rounded-xl border border-game-paper/15 bg-game-backdrop/90 shadow-lg';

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
  notice,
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
      {/* Board tools: top right. The left 64px belong to the tutorial hint button. */}
      <div
        className={`${FLOATING} corkboard-control-dock absolute right-3 z-20 flex max-w-[calc(100%-76px)] items-center px-1 font-sans text-game-paper`}
        style={{ top: 'calc(max(6px, var(--phone-system-top, 59px)) + 4px)' }}
      >
        {isPairing ? (
          <>
            <span role="status" className="whitespace-nowrap pl-3 text-ios-footnote">Chạm thẻ thứ hai</span>
            <button type="button" onClick={onCancelPairing} className={PILL_BUTTON}>Huỷ</button>
          </>
        ) : isStringSelected ? (
          <>
            <span role="status" className="sr-only">Đã chọn sợi dây</span>
            <button type="button" onClick={onClearString} className={PILL_BUTTON}>Bỏ chọn</button>
            <button type="button" onClick={onCutString} className={PILL_BUTTON}>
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
              className={`${PILL_BUTTON} tabular-nums`}
            >
              <PinAndString />
              <span className="flex flex-col items-start text-ios-caption-1 leading-4">
                <span>Dây khớp {verifiedKeyCount}/{requiredKeyCount}</span>
                <span className="text-game-paper/75">{placedCount} manh mối</span>
              </span>
            </button>
            <button type="button" onClick={onAutoArrange} aria-label="Xếp gọn" title="Xếp gọn các manh mối" className={PILL_BUTTON}>
              <IoGridOutline className="h-4 w-4" aria-hidden="true" />
              Xếp gọn
            </button>
          </>
        )}
      </div>

      {/* The one main action in the centre, and close on its own. */}
      <div
        className="corkboard-control-dock pointer-events-none absolute inset-x-4 z-20 mx-auto grid max-w-[480px] grid-cols-[1fr_auto_1fr] items-center font-sans text-game-paper"
        style={{ bottom: 'max(12px, calc(env(safe-area-inset-bottom, 0px) - 10px))' }}
      >
        <button
          type="button"
          onClick={onOpenConfrontation}
          aria-label={isReady ? 'Đối chất - đủ chứng cứ' : 'Đối chất'}
          data-ready={isReady || undefined}
          className={`${TOUCH} game-btn-primary pointer-events-auto col-start-2 rounded-xl px-6 text-white`}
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
          className={`${TOUCH} ${FLOATING} corkboard-close pointer-events-auto w-11 justify-self-end active:opacity-60`}
        >
          <IoCloseOutline className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Result of the last link, above Đối chất so it covers no card title. Always mounted to be announced. */}
      <div
        role="status"
        className="pointer-events-none absolute inset-x-4 z-20 flex justify-center text-center font-sans text-ios-footnote"
        style={{ bottom: 'calc(max(12px, env(safe-area-inset-bottom, 0px) - 10px) + 50px)' }}
      >
        {notice && (
          <span
            key={notice.id}
            data-key-match-stamp={notice.isMatch || undefined}
            className="flex animate-fadeIn items-center gap-1 rounded-full bg-game-paper px-3 py-1 text-game-ink shadow-md motion-reduce:animate-none"
          >
            {notice.isMatch && <IoCheckmarkCircle className="h-4 w-4 shrink-0 text-game-emerald" aria-hidden="true" />}
            {notice.text}
          </span>
        )}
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
          <span className="relative line-clamp-2 min-w-0 break-words text-ios-footnote font-medium">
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
