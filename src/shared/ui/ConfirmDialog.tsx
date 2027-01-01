import React, { useId, useRef } from 'react';
import { useSwipeBack } from '../gestures/useSwipeBack';
import { ActionButton } from './ActionButton';
import { useDialogFocus } from './useDialogFocus';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  /** The safe choice: red, first, focused. Back, Escape, a right swipe and a tap outside do the same. */
  stayLabel: string;
  confirmLabel: string;
  onStay: () => void;
  onConfirm: () => void;
  /** Red confirm button, for a step forward that is not a loss. */
  confirmIsPrimary?: boolean;
  confirmTestId?: string;
  /** Position and stacking of the backdrop. */
  layerClassName?: string;
}

/** The one design for every "are you sure" popup of the game. */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  stayLabel,
  confirmLabel,
  onStay,
  onConfirm,
  confirmIsPrimary = false,
  confirmTestId,
  layerClassName = 'fixed z-[90]',
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const messageId = useId();
  const swipeHandlers = useSwipeBack({ onBack: onStay, enabled: isOpen });
  const handleKeyDown = useDialogFocus(isOpen, dialogRef, onStay);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="alertdialog"
      data-ui-click
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onClick={onStay}
      onKeyDown={handleKeyDown}
      {...swipeHandlers}
      className={`${layerClassName} inset-0 flex animate-fadeIn select-none items-center justify-center bg-game-backdrop/90 px-4 soft-type font-sans motion-reduce:animate-none`}
    >
      <div
        onClick={event => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-white/15 bg-game-dossier p-5 text-game-text shadow-2xl"
      >
        <h2 id={titleId} className="text-ios-title-3">{title}</h2>
        <div id={messageId} className="mb-5 mt-2 text-ios-subheadline text-game-text-secondary">{message}</div>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton variant={confirmIsPrimary ? 'secondary' : 'primary'} onClick={onStay}>{stayLabel}</ActionButton>
          <ActionButton variant={confirmIsPrimary ? 'primary' : 'secondary'} data-testid={confirmTestId} onClick={onConfirm}>
            {confirmLabel}
          </ActionButton>
        </div>
      </div>
    </div>
  );
};
