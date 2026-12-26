import React from 'react';
import { IoCloseOutline, IoEyeOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';
import { STRIKE_LABEL, strikesLeftText } from '../../../../shared/strikes';
import type { ConfrontationStepPhase } from '../../confrontationEngine';

const ICON_BUTTON =
  'min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl border border-game-paper/25 bg-game-backdrop/80 text-game-paper cursor-pointer active:scale-[0.97] active:opacity-75 transition-[transform,opacity] duration-[85ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber';

/** Tally marks: finished steps in chalk, the current one in amber (red at the verdict). */
const TallyProgress: React.FC<{
  totalSteps: number;
  currentStep: number;
  displayStep: number;
  phase: ConfrontationStepPhase;
}> = ({ totalSteps, currentStep, displayStep, phase }) => (
  <div
    role="progressbar"
    aria-label="Tiến độ thẩm vấn"
    aria-valuemin={1}
    aria-valuemax={totalSteps}
    aria-valuenow={currentStep + 1}
    className="flex h-4 items-end justify-center gap-1.5"
  >
    {Array.from({ length: totalSteps }).map((_, idx) => {
      const tone =
        idx === displayStep
          ? phase === 'ending' || phase === 'resolved'
            ? 'h-4 bg-game-crimson'
            : 'h-4 bg-game-amber'
          : idx < displayStep
            ? 'h-3 bg-game-paper'
            : 'h-3 bg-game-paper/25';
      return <span key={idx} aria-hidden="true" className={`w-[3px] rotate-6 rounded-full ${tone}`} />;
    })}
  </div>
);

export const RoomHeader: React.FC<{
  husbandName: string;
  totalSteps: number;
  currentStep: number;
  displayStep: number;
  phase: ConfrontationStepPhase;
  strikesLeft: number;
  maxStrikes: number;
  isMuted: boolean;
  onToggleMute?: () => void;
  onBack: () => void;
}> = (props) => (
  <header className="relative z-20 flex w-full shrink-0 items-center justify-between gap-2 px-4">
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        props.onBack();
      }}
      aria-label="Đóng đối chất"
      className={ICON_BUTTON}
    >
      <IoCloseOutline className="h-5 w-5" aria-hidden="true" />
    </button>

    <div className="flex min-w-0 flex-col items-center gap-1 rounded-[3px] border border-game-paper/20 bg-game-backdrop/90 px-3 py-1.5 shadow-md">
      <h2 id="confrontation-title" className="max-w-full truncate font-sans text-ios-footnote font-semibold text-game-paper">
        Đối chất · {props.husbandName}
      </h2>
      <TallyProgress
        totalSteps={props.totalSteps}
        currentStep={props.currentStep}
        displayStep={props.displayStep}
        phase={props.phase}
      />
    </div>

    <div className="flex shrink-0 items-center gap-1.5">
      {props.onToggleMute && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            props.onToggleMute?.();
          }}
          aria-label={props.isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          aria-pressed={props.isMuted}
          className={ICON_BUTTON}
        >
          {props.isMuted ? (
            <IoVolumeMuteOutline className="h-5 w-5" aria-hidden="true" />
          ) : (
            <IoVolumeHighOutline className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      )}
      <div
        aria-label={`${STRIKE_LABEL}: ${strikesLeftText(props.strikesLeft, props.maxStrikes)}`}
        className="flex min-h-[28px] items-center gap-1.5 rounded-[3px] border border-game-paper/20 bg-game-backdrop/90 px-2 font-sans text-ios-caption-1 tabular-nums text-game-paper"
      >
        <IoEyeOutline className="h-3.5 w-3.5 text-game-amber" aria-hidden="true" />
        <span>{strikesLeftText(props.strikesLeft, props.maxStrikes)}</span>
      </div>
    </div>
  </header>
);
