import React, { useRef } from 'react';
import { useDialogFocus } from '../../../../shared/ui/useDialogFocus';
import { ActionButton } from '../ActionButton';

export const LeaveDialog: React.FC<{ isOpen: boolean; onStay: () => void; onLeave: () => void }> = ({
  isOpen,
  onStay,
  onLeave,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const handleKeyDown = useDialogFocus(isOpen, ref, onStay);
  if (!isOpen) return null;

  return (
    <div
      ref={ref}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="leave-confrontation-title"
      aria-describedby="leave-confrontation-note"
      onKeyDown={handleKeyDown}
      className="absolute inset-0 z-[85] flex items-center justify-center bg-game-backdrop/90 px-4 font-sans"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-game-dossier p-5 text-game-text shadow-2xl">
        <h2 id="leave-confrontation-title" className="text-ios-title-3">Dừng đối chất?</h2>
        <p id="leave-confrontation-note" className="mb-5 mt-2 text-ios-subheadline text-game-text-secondary">
          Không mất lượt, nhưng lần sau phải hỏi lại từ đầu.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={onStay}>Hỏi tiếp</ActionButton>
          <ActionButton variant="secondary" onClick={onLeave}>Dừng lại</ActionButton>
        </div>
      </div>
    </div>
  );
};
