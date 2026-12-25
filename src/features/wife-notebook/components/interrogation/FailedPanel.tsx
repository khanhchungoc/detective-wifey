import React from 'react';
import { IoSearchOutline } from 'react-icons/io5';
import { ActionButton } from '../ActionButton';
import { StrikeSlip } from './StrikeSlip';

/** False branch: no accusation actions, only the way back to the investigation. */
export const FailedPanel: React.FC<{
  isSafePractice: boolean;
  usedStrikes: number;
  maxStrikes: number;
  isDeckReady: boolean;
  onBack: () => void;
}> = ({ isSafePractice, usedStrikes, maxStrikes, isDeckReady, onBack }) => (
  <div className="space-y-3 pt-2">
    <StrikeSlip
      message={
        isSafePractice
          ? 'Màn hướng dẫn: Chưa mất lượt nghi ngờ, quay lại nối thêm chứng cứ'
          : 'Cảnh báo: Mất 1 lượt nghi ngờ khi rút lui'
      }
      usedStrikes={usedStrikes}
      maxStrikes={maxStrikes}
      showBoxes={!isSafePractice}
    />
    <ActionButton
      data-testid="confrontation-return-investigate"
      icon={IoSearchOutline}
      disabled={!isDeckReady}
      onClick={onBack}
    >
      Quay lại điều tra
    </ActionButton>
  </div>
);
