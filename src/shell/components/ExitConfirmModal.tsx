import React, { useRef } from 'react';
import { IoLogOutOutline, IoPlay, IoWarningOutline } from 'react-icons/io5';
import { useSwipeBack } from '../../shared/gestures/useSwipeBack';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';

export interface ExitConfirmModalProps {
  isOpen: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onStay,
  onLeave,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const swipeHandlers = useSwipeBack({ onBack: onStay, enabled: isOpen });
  const handleKeyDown = useDialogFocus(isOpen, dialogRef, onStay);

  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="exit-confirm-title"
      aria-describedby="exit-confirm-desc"
      onClick={onStay}
      onKeyDown={handleKeyDown}
      {...swipeHandlers}
      className="glass-scrim absolute inset-0 z-[100] flex items-center justify-center p-4 animate-fadeIn select-none font-sans"
    >
      <div
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
        className="glass-elevated w-full max-w-xs rounded-2xl p-5 space-y-4 text-white text-center animate-popIn"
      >
        <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 mx-auto flex items-center justify-center">
          <IoWarningOutline className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h3 id="exit-confirm-title" className="text-base font-bold text-white tracking-tight">
            Bạn có chắc muốn thoát game?
          </h3>
          <p id="exit-confirm-desc" className="text-xs text-slate-300 leading-relaxed">
            Các manh mối đã ghim được lưu trên máy này. Lần sau chọn &quot;Tiếp tục&quot; để chơi tiếp.
          </p>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onStay}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 font-bold text-xs shadow-md active:scale-95 transition-all text-white"
          >
            <IoPlay className="w-4 h-4 fill-white shrink-0" />
            <span>Tiếp tục chơi</span>
          </button>

          <button
            type="button"
            onClick={onLeave}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-slate-300 hover:text-white font-semibold text-xs active:scale-95 transition-all"
          >
            <IoLogOutOutline className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Rời khỏi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
