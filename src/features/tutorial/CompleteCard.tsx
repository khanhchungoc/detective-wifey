import React from 'react';
import { IoAlertCircleOutline, IoArrowForwardOutline, IoCheckmarkCircleOutline, IoRefreshOutline } from 'react-icons/io5';
import { STRIKE_SHARED_NOTE } from '../../shared/strikes';

interface CompleteCardProps {
  titleId: string;
  onEnterLevel1?: () => void;
  onReplayLevel0?: () => void;
}

export const CompleteCard: React.FC<CompleteCardProps> = ({ titleId, onEnterLevel1, onReplayLevel0 }) => (
  <div className="flex flex-col items-center text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-game-elevated">
      <IoCheckmarkCircleOutline aria-hidden="true" className="h-8 w-8 text-game-emerald" />
    </div>
    <h2 id={titleId} className="text-ios-title-3 font-semibold text-game-text">
      Xuất sắc, xong Màn 0
    </h2>
    <p className="mt-2 text-ios-subheadline text-game-text-secondary">
      Bạn đã nắm trọn 4 bước điều tra: Xem - Ghim - Nối dây - Đối chất.
    </p>

    <div className="mt-4 w-full rounded-xl border border-white/10 bg-game-elevated p-3.5 text-left">
      <div className="mb-1 flex items-center gap-2 text-game-text">
        <IoAlertCircleOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-game-amber" />
        <span className="text-ios-footnote font-semibold">Nhắc nhỏ trước khi vào Màn 1</span>
      </div>
      <p className="text-ios-footnote text-game-text-secondary">
        {STRIKE_SHARED_NOTE} Nhớ nối đủ các cặp bằng chứng chốt trước khi Đối chất nhé.
      </p>
    </div>

    <div className="mt-5 flex w-full flex-col gap-2">
      <button
        type="button"
        onClick={onEnterLevel1}
        className="touch-target-min min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-game-crimson px-4 py-3 text-ios-headline text-game-text active:scale-[0.98] active:opacity-85 transition-[transform,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
      >
        <span>Vào Màn 1 ngay</span>
        <IoArrowForwardOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
      </button>
      <button
        type="button"
        onClick={onReplayLevel0}
        className="touch-target-min min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-4 py-2 text-ios-subheadline font-medium text-game-text-secondary hover:text-game-text active:opacity-75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        <IoRefreshOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        <span>Chơi lại Màn 0</span>
      </button>
    </div>
  </div>
);
