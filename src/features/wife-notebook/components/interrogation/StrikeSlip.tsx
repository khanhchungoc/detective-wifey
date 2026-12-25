import React from 'react';
import { IoCloseOutline, IoWarningOutline } from 'react-icons/io5';
import { INK_TEXT, INK_TEXT_STRONG, PaperSurface, Staple } from '../../../../shared/ui/DossierFolderParts';

/** Paper warning slip with one box per strike; used boxes are crossed out in red. */
export const StrikeSlip: React.FC<{
  message: string;
  usedStrikes: number;
  maxStrikes: number;
  showBoxes?: boolean;
}> = ({ message, usedStrikes, maxStrikes, showBoxes = true }) => (
  <div className="relative rounded-[2px] bg-game-manila px-3.5 py-3 shadow-md">
    <PaperSurface />
    <Staple className="absolute -top-1 left-4 h-3.5 w-10 -rotate-6" />
    <div className="relative space-y-2">
      <p className={`${INK_TEXT_STRONG} flex items-start gap-2 text-ios-footnote`}>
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
          <span className={`${INK_TEXT} text-ios-subheadline tabular-nums`}>{`${usedStrikes}/${maxStrikes}`}</span>
        </div>
      )}
    </div>
  </div>
);
