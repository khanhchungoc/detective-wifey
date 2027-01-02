import React from 'react';
import { IoWarningOutline } from 'react-icons/io5';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT } from '../../paperText';

/** Paper warning slip after a missed confrontation. */
export const WarningSlip: React.FC<{ message: string; reason?: string }> = ({ message, reason }) => (
  <div className="relative rounded-[2px] bg-game-paper px-5 py-4 shadow-md short:py-3">
    <PaperSurface worn={false} />
    <div className="relative space-y-3 short:space-y-2">
      {reason && (
        <p data-testid="confrontation-failure-reason" className={`${PAPER_TEXT} text-ios-subheadline`}>{reason}</p>
      )}
      <p className={`${PAPER_TEXT} flex items-start gap-2 text-ios-subheadline`}>
        <IoWarningOutline className="mt-0.5 h-4 w-4 shrink-0 text-game-crimson-deep" aria-hidden="true" />
        <span>{message}</span>
      </p>
    </div>
  </div>
);
