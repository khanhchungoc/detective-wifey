import React from 'react';
import { IoCloseOutline, IoWarningOutline } from 'react-icons/io5';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT } from '../../paperText';

/** Paper warning slip with one box per strike; used boxes are crossed out in red. */
export const StrikeSlip: React.FC<{
  message: string;
  usedStrikes: number;
  maxStrikes: number;
  showBoxes?: boolean;
}> = ({ message, usedStrikes, maxStrikes, showBoxes = true }) => (
  <div className="relative rounded-[2px] bg-game-paper px-5 py-4 shadow-md">
    <PaperSurface worn={false} />
    <div className="relative space-y-3">
      <p className={`${PAPER_TEXT} flex items-start gap-2 text-ios-subheadline`}>
        <IoWarningOutline className="mt-0.5 h-4 w-4 shrink-0 text-game-crimson-deep" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {showBoxes && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: maxStrikes }).map((_, idx) => (
              <span key={idx} className="flex h-6 w-6 items-center justify-center border-2 border-game-ink/60">
                {idx < usedStrikes && <IoCloseOutline className="h-6 w-6 text-game-crimson-deep" />}
              </span>
            ))}
          </div>
          <span className={`${PAPER_TEXT} text-ios-subheadline tabular-nums`}>{`${usedStrikes}/${maxStrikes}`}</span>
        </div>
      )}
    </div>
  </div>
);
