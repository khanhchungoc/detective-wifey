import React, { useId, useRef } from 'react';
import { IoAlertCircleOutline } from 'react-icons/io5';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';

export interface ProgressLossConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onStay: () => void;
  onConfirm: () => void;
}

/** Shown before any action that deletes pinned clues. */
export const ProgressLossConfirmModal: React.FC<ProgressLossConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  onStay,
  onConfirm,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const messageId = useId();
  const handleKeyDown = useDialogFocus(isOpen, dialogRef, onStay);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-game-backdrop/90 px-4 font-sans"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 border-l-4 border-l-game-crimson bg-game-dossier p-5 text-game-text shadow-2xl">
        <div className="mb-3 flex items-center gap-2.5">
          <IoAlertCircleOutline aria-hidden="true" className="h-6 w-6 shrink-0 text-game-crimson" />
          <h2 id={titleId} className="text-ios-title-3 text-game-text">
            {title}
          </h2>
        </div>
        <p id={messageId} className="mb-5 text-ios-subheadline text-game-text-secondary">
          {message}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onStay}
            className="touch-target-min rounded-xl border border-white/15 bg-game-elevated px-4 py-3 text-ios-headline text-game-text active:scale-[0.97] active:opacity-75 transition-transform"
          >
            Giữ lại
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="touch-target-min rounded-xl bg-game-crimson px-4 py-3 text-ios-headline text-game-text active:scale-[0.97] active:opacity-75 transition-transform"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
