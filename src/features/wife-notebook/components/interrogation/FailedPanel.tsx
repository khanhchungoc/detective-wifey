import React from 'react';
import { IoSearchOutline } from 'react-icons/io5';
import type { ConfrontationFailureCause } from '../../confrontationEngine';
import { ActionButton } from '../../../../shared/ui/ActionButton';
import { WarningSlip } from './WarningSlip';

export const FAILURE_REASONS: Record<Exclude<ConfrontationFailureCause, 'unlinked'>, string> = {
  wrong_suspect: 'Nhầm người rồi. Xem lại ai mới là nghi phạm.',
  red_herring: 'Chuyện này anh ấy giải thích được. Hỏi hướng khác.',
  missing_link: 'Hướng này đúng, nhưng chưa có dây nối làm bằng chứng. Quay lại bảng và nối thêm thẻ.',
  no_proof: 'Chưa đủ bằng chứng. Đi tìm thêm rồi hỏi lại.',
};

/** False branch: no accusation actions, only the reason and the way out. */
export const FailedPanel: React.FC<{
  isSafePractice: boolean;
  cause?: ConfrontationFailureCause;
  missingProof?: string;
  isDeckReady: boolean;
  onBack: () => void;
}> = ({ isSafePractice, cause, missingProof, isDeckReady, onBack }) => {
  const cost = isSafePractice
    ? 'Màn hướng dẫn: không bị trừ sao, quay lại nối thêm chứng cứ.'
    : 'Đối chất hụt: khi thắng sẽ bị trừ sao.';

  return (
    <div className="space-y-3 pt-2">
      {/* An unlinked miss costs nothing, so there is no slip: only the way back. */}
      {cause !== 'unlinked' && (
        <WarningSlip
          reason={missingProof
            ? `Hướng này đúng, nhưng còn thiếu bằng chứng: ${missingProof}. Quay lại bảng và nối thêm thẻ.`
            : cause && FAILURE_REASONS[cause]}
          message={cost}
        />
      )}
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
};
