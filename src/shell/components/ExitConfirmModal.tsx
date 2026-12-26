import React from 'react';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';

export interface ExitConfirmModalProps {
  isOpen: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({ isOpen, onStay, onLeave }) => (
  <ConfirmDialog
    isOpen={isOpen}
    title="Bạn có chắc muốn thoát game?"
    message={'Các manh mối đã ghim được lưu trên máy này. Lần sau chọn "Tiếp tục" để chơi tiếp.'}
    stayLabel="Tiếp tục chơi"
    confirmLabel="Rời khỏi"
    onStay={onStay}
    onConfirm={onLeave}
    layerClassName="absolute z-[100]"
  />
);
