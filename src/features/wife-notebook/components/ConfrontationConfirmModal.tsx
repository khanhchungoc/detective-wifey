import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { IoChevronBackOutline, IoCloseOutline, IoWarningOutline } from 'react-icons/io5';
import { playSfx, preloadSfx } from '../../../shared/audio/gameAudio';
import { CutIn } from '../../../shared/ui/CutIn';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import { useDialogFocus } from '../../../shared/ui/useDialogFocus';
import { STRIKE_LABEL, strikesLeftText } from '../../../shared/strikes';
import wifePoint from '../assets/wife-point-cut-in.webp';
import wifePointStill from '../assets/wife-point-still.webp';
import '../notebook.css';
import type { ConfrontationPreflightInfo, SuspectOnBoard } from '../confrontationEngine';
import { ActionButton } from '../../../shared/ui/ActionButton';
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

  const [cutIn, setCutIn] = useState(false);
  const handleDialogKeys = useDialogFocus(isOpen, dialogRef, onCancel);

  // Fetched while the player reads the case file, so the cut-in starts without a wait.
  useEffect(() => {
    if (!isOpen) return;
    new Image().src = reduced ? wifePointStill : wifePoint;
    preloadSfx('sense');
  }, [isOpen, reduced]);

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

  const { strikesLeft, maxStrikes, needsStrings } = preflight;
  const isLastLife = levelNumber !== 0 && strikesLeft === 1;
  const count = strikesLeft !== undefined && maxStrikes !== undefined
    ? `${STRIKE_LABEL}: ${strikesLeftText(strikesLeft, maxStrikes)}.`
    : null;
  let warning = count ? `Đối chất thất bại: mất 1 lượt. ${count}` : 'Đối chất thất bại: mất 1 lượt.';
  if (levelNumber === 0) warning = 'Màn hướng dẫn: Chưa đủ chứng cứ sẽ không mất lượt.';
  else if (isLastLife) warning = `${count ?? ''} Thất bại lần này là hết màn, mọi manh mối đã ghim sẽ mất.`.trim();

  const handleSelectSuspect = (id: string) => {
    setInternalSelectedId(id);
    onSelectSuspect?.(id);
  };

  const handleResetSuspect = () => {
    setInternalSelectedId(null);
    onSelectSuspect?.(null);
  };

  // The interrogation, with its sound and voice, starts only after the cut-in.
  const handleConfirm = () => {
    if (!selectedSuspect || cutIn) return;
    playSfx('sense');
    setCutIn(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-confrontation-title"
      className="absolute inset-0 z-[75] flex items-center justify-center p-4 sm:p-5 bg-game-backdrop/90 select-none font-sans animate-fadeIn"
      style={{ paddingTop: 'max(16px, var(--phone-system-top, 59px))' }}
      onClick={onCancel}
      {...swipeHandlers}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[560px] max-h-full flex flex-col animate-scaleUp outline-none"
        onClick={e => e.stopPropagation()}
        onKeyDown={e => {
          // The notebook overlay behind has its own trap: these keys stay in this sheet.
          if (e.key === 'Escape' || e.key === 'Tab') e.stopPropagation();
          handleDialogKeys(e);
        }}
      >
        {/* Header and buttons stay in place; only the case file between them scrolls. */}
        <div className="dossier-folder-sheet relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 text-game-text">
          <header className="flex shrink-0 items-center gap-1 py-2 pl-4 pr-2">
            {!isStep1 && hasSuspectList && (
              <button
                type="button"
                onClick={handleResetSuspect}
                aria-label="Chọn nghi phạm khác"
                className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
              >
                <IoChevronBackOutline className="h-5 w-5" />
              </button>
            )}
            <h3 id="confirm-confrontation-title" className="min-w-0 flex-1 truncate text-ios-headline text-game-text">
              {isStep1 ? 'Chọn nghi phạm' : 'Xác nhận đối chất'}
            </h3>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Đóng"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
            >
              <IoCloseOutline className="h-5 w-5" />
            </button>
          </header>

          {isStep1 ? (
            hasSuspectList ? (
              <div className="min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-4">
                <SuspectDossierStage
                  suspects={suspectsOnBoard}
                  reduced={reduced}
                  onSelect={handleSelectSuspect}
                />
              </div>
            ) : (
              <div className="space-y-6 px-4 pb-4 pt-6 text-center">
                <p className="text-ios-subheadline text-game-text-secondary">
                  Chưa có nghi phạm. Hãy ghim một người lên bảng điều tra trước.
                </p>
                <ActionButton variant="secondary" onClick={onCancel}>Điều tra thêm</ActionButton>
              </div>
            )
          ) : (
            <>
              <div className="min-h-0 overflow-y-auto overflow-x-hidden px-4">
                <ConfrontationBrief
                  key={currentSuspectId}
                  suspect={selectedSuspect}
                  caseIndex={suspectsOnBoard.indexOf(selectedSuspect)}
                  husbandName={husbandName}
                  preflight={preflight}
                  getSourceApp={getSourceApp}
                />
              </div>

              <footer className="shrink-0 space-y-3 p-4">
                {needsStrings && (
                  <p className="text-center text-ios-footnote text-game-text">
                    Chưa có dây nối nào. Nối các thẻ trên bảng trước đã.
                  </p>
                )}
                {(preflight.successRate < 100 || isLastLife) && (
                  <p role="alert" className="flex items-start justify-center gap-1.5 text-center text-ios-footnote text-game-text-secondary">
                    <IoWarningOutline aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-game-amber" />
                    <span>{warning}</span>
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <ActionButton variant="secondary" onClick={onCancel}>Điều tra thêm</ActionButton>
                  <ActionButton data-testid="confrontation-confirm-cta" onClick={handleConfirm}>{confrontLabel}!</ActionButton>
                </div>
              </footer>
            </>
          )}
        </div>
      </div>

      {cutIn && selectedSuspect && (
        <CutIn name="confrontation" src={wifePoint} still={wifePointStill} aspectClass="aspect-[3/2]" onDone={() => onConfirmConfront(selectedSuspect.id)} />
      )}
    </div>
  );
};
