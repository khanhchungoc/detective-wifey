import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { IoChevronBackOutline, IoCloseOutline, IoWarningOutline } from 'react-icons/io5';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import '../notebook.css';
import type { ConfrontationPreflightInfo, SuspectOnBoard } from '../confrontationEngine';
import { ConfrontationBrief, type GetSourceApp } from './dossier/ConfrontationBrief';
import { SuspectDossierStage } from './dossier/SuspectDossierStage';

export { getDeckTrackOffsetPct, resolveSwipeStep } from './dossier/EvidenceSwipeDeck';

export const CONFRONTATION_LABELS = ['Vào việc'] as const;

export interface ConfrontationConfirmModalProps {
  isOpen: boolean;
  preflight: ConfrontationPreflightInfo;
  suspectsOnBoard?: SuspectOnBoard[];
  selectedSuspectId?: string | null;
  husbandName: string;
  levelNumber?: number;
  getSourceApp?: GetSourceApp;
  onSelectSuspect?: (suspectId: string | null) => void;
  onConfirmConfront: (suspectId?: string) => void;
  onCancel: () => void;
}

export const ConfrontationConfirmModal: React.FC<ConfrontationConfirmModalProps> = ({
  isOpen,
  preflight,
  suspectsOnBoard = [],
  selectedSuspectId,
  getSourceApp,
  husbandName,
  levelNumber = 1,
  onSelectSuspect,
  onConfirmConfront,
  onCancel,
}) => {
  const reduced = Boolean(useReducedMotion());
  const dialogRef = useRef<HTMLDivElement>(null);
  const confrontLabel = CONFRONTATION_LABELS[0];

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(selectedSuspectId ?? null);

  useEffect(() => {
    if (selectedSuspectId !== undefined) {
      setInternalSelectedId(selectedSuspectId);
    }
  }, [selectedSuspectId]);

  const hasSuspectList = suspectsOnBoard.length > 0;
  const currentSuspectId = selectedSuspectId !== undefined ? selectedSuspectId : internalSelectedId;
  const selectedSuspect = suspectsOnBoard.find(suspect => suspect.id === currentSuspectId);
  const isStep1 = !selectedSuspect;

  const swipeHandlers = useSwipeBack({
    onBack: isStep1 ? onCancel : (hasSuspectList ? () => handleResetSuspect() : onCancel),
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus({ preventScroll: true });
  }, [isOpen, isStep1]);

  if (!isOpen) return null;

  const handleSelectSuspect = (id: string) => {
    setInternalSelectedId(id);
    onSelectSuspect?.(id);
  };

  const handleResetSuspect = () => {
    setInternalSelectedId(null);
    onSelectSuspect?.(null);
  };

  const handleConfirm = () => {
    if (selectedSuspect) onConfirmConfront(selectedSuspect.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-confrontation-title"
      className="absolute inset-0 z-[75] flex items-center justify-center p-4 sm:p-5 bg-game-backdrop/90 backdrop-blur-md select-none font-sans animate-fadeIn"
      style={{ paddingTop: 'max(16px, var(--phone-system-top, 59px))' }}
      onClick={onCancel}
      {...swipeHandlers}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[560px] max-h-full flex flex-col animate-scaleUp outline-none"
        onClick={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
      >
        {/* Main Sealed Dark Casefile Container */}
        <div className="dossier-folder-sheet relative flex min-h-0 flex-1 flex-col gap-4 sm:gap-5 overflow-y-auto overflow-x-hidden rounded-[8px] border border-white/10 p-5 sm:p-6 text-game-text">
          <header className="flex items-center gap-2 border-b border-slate-800 pb-3 shrink-0">
            {!isStep1 && hasSuspectList && (
              <button
                type="button"
                onClick={handleResetSuspect}
                aria-label="Chọn nghi phạm khác"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-slate-300 hover:bg-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
              >
                <IoChevronBackOutline className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <span className="block font-sans text-ios-caption-2 font-bold uppercase tracking-[0.14em] text-game-crimson truncate">
                {isStep1 ? 'HỒ SƠ NGHI PHẠM' : 'HỒ SƠ ĐỐI CHẤT'}
              </span>
              <h3
                id="confirm-confrontation-title"
                className={isStep1 ? 'text-sm sm:text-base font-bold tracking-tight text-game-text' : 'sr-only'}
              >
                {isStep1 ? 'Chọn nghi phạm' : 'Xác nhận đối chất'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Đóng"
              className="ml-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-slate-300 hover:bg-slate-800 hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
            >
              <IoCloseOutline className="h-5 w-5" />
            </button>
          </header>

          {isStep1 ? (
            hasSuspectList ? (
              <SuspectDossierStage
                suspects={suspectsOnBoard}
                reduced={reduced}
                onSelect={handleSelectSuspect}
              />
            ) : (
              <div className="py-8 px-2 text-center space-y-4">
                <p className="font-sans text-sm text-slate-400">
                  Chưa có nghi phạm. Hãy ghim một người lên bảng điều tra trước.
                </p>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] px-4 py-2 font-sans text-ios-caption-1 font-bold uppercase tracking-wider text-game-crimson transition-colors hover:bg-game-crimson/10 cursor-pointer"
                >
                  Điều tra thêm
                </button>
              </div>
            )
          ) : (
            <>
              <ConfrontationBrief
                key={currentSuspectId}
                suspect={selectedSuspect}
                caseIndex={suspectsOnBoard.indexOf(selectedSuspect)}
                husbandName={husbandName}
                preflight={preflight}
                getSourceApp={getSourceApp}
              />

              {preflight.successRate < 100 && (
                <p
                  role="alert"
                  className="flex items-center justify-center gap-2 rounded-[4px] border border-dashed border-game-crimson/55 bg-game-crimson/10 px-3.5 py-2.5 font-sans text-ios-caption-2 font-semibold text-game-text shrink-0"
                >
                  <IoWarningOutline aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-game-crimson" />
                  {levelNumber === 0
                    ? 'Màn hướng dẫn: Chưa đủ chứng cứ sẽ không mất lượt nghi ngờ.'
                    : 'Đối chất thất bại: mất 1 lượt nghi ngờ.'}
                </p>
              )}

              <footer className="flex flex-col items-center gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  data-testid="confrontation-confirm-cta"
                  onClick={handleConfirm}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-[4px] bg-game-crimson px-5 py-3 text-center font-sans text-ios-footnote font-bold uppercase tracking-wider text-white transition-transform hover:bg-game-crimson-deep active:scale-[0.98] cursor-pointer"
                >
                  <span>{confrontLabel.toLocaleUpperCase('vi')}!</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] px-4 py-2 font-sans text-ios-caption-2 font-bold uppercase tracking-wider text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-slate-200 cursor-pointer"
                >
                  Điều tra thêm
                </button>
              </footer>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
