import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { IoCloseOutline, IoWarningOutline } from 'react-icons/io5';
import { playSfx, preloadSfx } from '../../../shared/audio/gameAudio';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import { useDialogFocus } from '../../../shared/ui/useDialogFocus';
import { STRIKE_LABEL, strikesLeftText } from '../../../shared/strikes';
import '../notebook.css';
import type { ConfrontationPreflightInfo, SuspectOnBoard } from '../confrontationEngine';
import { ActionButton } from '../../../shared/ui/ActionButton';
import { SuspectDossierStage } from './dossier/SuspectDossierStage';
import { preloadWifePoint, WifePointCutIn } from './WifePointCutIn';

export const CONFRONTATION_LABELS = ['Vào việc'] as const;

export interface ConfrontationConfirmModalProps {
  isOpen: boolean;
  preflight: ConfrontationPreflightInfo;
  suspectsOnBoard?: SuspectOnBoard[];
  selectedSuspectId?: string | null;
  levelNumber?: number;
  onSelectSuspect?: (suspectId: string | null) => void;
  onConfirmConfront: (suspectId?: string) => void;
  onCancel: () => void;
}

export const ConfrontationConfirmModal: React.FC<ConfrontationConfirmModalProps> = ({
  isOpen,
  preflight,
  suspectsOnBoard = [],
  selectedSuspectId,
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
  const isStep1 = !suspectsOnBoard.some(suspect => suspect.id === (selectedSuspectId !== undefined ? selectedSuspectId : internalSelectedId));
  // Step 2 is a ConfirmDialog, which has its own back, focus and swipe handling.
  const handleDialogKeys = useDialogFocus(isOpen && isStep1, dialogRef, onCancel);

  // Fetched while the player picks a suspect, so the cut-in starts without a wait.
  useEffect(() => {
    if (!isOpen) return;
    preloadWifePoint();
    preloadSfx('sense');
  }, [isOpen]);

  const hasSuspectList = suspectsOnBoard.length > 0;
  const currentSuspectId = selectedSuspectId !== undefined ? selectedSuspectId : internalSelectedId;
  const selectedSuspect = suspectsOnBoard.find(suspect => suspect.id === currentSuspectId);

  const swipeHandlers = useSwipeBack({ onBack: onCancel, enabled: isOpen && isStep1 });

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
  // Always shown, whatever the board holds, so it never hints whether the accusation will win.
  let warning = count ? `Đối chất thất bại: mất 1 lượt. ${count}` : 'Đối chất thất bại: mất 1 lượt.';
  if (levelNumber === 0) warning = 'Màn hướng dẫn: sai không mất lượt.';
  else if (isLastLife) warning = `${count ?? ''} Thất bại lần này là hết màn, mọi manh mối đã ghim sẽ mất.`.trim();

  const handleSelectSuspect = (id: string) => {
    setInternalSelectedId(id);
    onSelectSuspect?.(id);
  };

  // The interrogation, with its sound and voice, starts only after the cut-in.
  const handleConfirm = () => {
    if (!selectedSuspect || cutIn) return;
    playSfx('sense');
    setCutIn(true);
  };

  if (selectedSuspect) {
    return (
      // The notebook overlay behind has its own focus trap: Tab stays in this popup.
      <div onKeyDown={event => { if (event.key === 'Tab') event.stopPropagation(); }}>
        <ConfirmDialog
          isOpen
          layerClassName="absolute z-[75]"
          title={`Đối chất ${selectedSuspect.displayName}?`}
          message={(
            <>
              <p role="alert" className="flex items-start gap-1.5">
                <IoWarningOutline aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-game-amber" />
                <span>{warning}</span>
              </p>
              {needsStrings && (
                <p className="mt-2 text-game-text">Chưa có dây nối nào. Nối các thẻ trên bảng trước đã.</p>
              )}
            </>
          )}
          stayLabel="Điều tra thêm"
          confirmLabel={`${confrontLabel}!`}
          confirmIsPrimary
          confirmTestId="confrontation-confirm-cta"
          onStay={onCancel}
          onConfirm={handleConfirm}
        />
        {cutIn && <WifePointCutIn name="confrontation" onDone={() => onConfirmConfront(selectedSuspect.id)} />}
      </div>
    );
  }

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
            <h3 id="confirm-confrontation-title" className="min-w-0 flex-1 truncate text-ios-headline text-game-text">
              Chọn nghi phạm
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

          {hasSuspectList ? (
            <div className="min-h-0 overflow-y-auto overflow-x-hidden px-4 pb-4">
              <SuspectDossierStage suspects={suspectsOnBoard} reduced={reduced} onSelect={handleSelectSuspect} />
            </div>
          ) : (
            <div className="space-y-6 px-4 pb-4 pt-6 text-center">
              <p className="text-ios-subheadline text-game-text-secondary">
                Chưa có nghi phạm. Hãy ghim một người lên bảng điều tra trước.
              </p>
              <ActionButton variant="secondary" onClick={onCancel}>Điều tra thêm</ActionButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
