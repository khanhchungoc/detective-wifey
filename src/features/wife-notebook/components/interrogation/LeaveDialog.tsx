import React from 'react';
import { ConfirmDialog } from '../../../../shared/ui/ConfirmDialog';

export const LeaveDialog: React.FC<{ isOpen: boolean; onStay: () => void; onLeave: () => void }> = ({
  isOpen,
  onStay,
  onLeave,
}) => (
  <ConfirmDialog
    isOpen={isOpen}
    title="Dừng đối chất?"
    message="Không bị trừ sao, nhưng lần sau phải hỏi lại từ đầu."
    stayLabel="Hỏi tiếp"
    confirmLabel="Dừng lại"
    onStay={onStay}
    onConfirm={onLeave}
    layerClassName="absolute z-[85]"
  />
);
