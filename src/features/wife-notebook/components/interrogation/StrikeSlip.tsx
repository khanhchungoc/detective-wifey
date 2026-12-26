import React from 'react';
import { IoWarningOutline } from 'react-icons/io5';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { StrikeBoxes } from '../../../../shared/ui/StrikeBoxes';
import { STRIKE_LABEL, strikesLeftText } from '../../../../shared/strikes';
import { PAPER_TEXT, PAPER_TEXT_STRONG } from '../../paperText';

/** Paper warning slip with one box per life; lost boxes are crossed out in red, the count shows what remains. */
export const StrikeSlip: React.FC<{
  message: string;
  reason?: string;
  strikesLeft: number;
  maxStrikes: number;
  showBoxes?: boolean;
}> = ({ message, reason, strikesLeft, maxStrikes, showBoxes = true }) => (
  <div className="relative rounded-[2px] bg-game-paper px-5 py-4 shadow-md short:py-3">
    <PaperSurface worn={false} />
    <div className="relative space-y-3 short:space-y-2">
      {reason && (
        <p data-testid="confrontation-failure-reason" className={`${PAPER_TEXT_STRONG} text-ios-subheadline`}>{reason}</p>
      )}
      <p className={`${PAPER_TEXT} flex items-start gap-2 text-ios-subheadline`}>
        <IoWarningOutline className="mt-0.5 h-4 w-4 shrink-0 text-game-crimson-deep" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {showBoxes && (
        <div className="flex items-center justify-between gap-2">
          <StrikeBoxes strikesLeft={strikesLeft} maxStrikes={maxStrikes} />
          <span className={`${PAPER_TEXT} text-ios-footnote tabular-nums`}>
            {`${STRIKE_LABEL}: ${strikesLeftText(strikesLeft, maxStrikes)}`}
          </span>
        </div>
      )}
    </div>
  </div>
);
