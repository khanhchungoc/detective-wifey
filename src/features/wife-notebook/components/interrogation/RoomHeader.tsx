import React from 'react';
import { IoCloseOutline, IoEyeOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';
import { STRIKE_LABEL, strikesLeftText } from '../../../../shared/strikes';
import type { ConfrontationStepPhase } from '../../confrontationEngine';

/** The close button, name plate and sound button share one height and one surface. */
const PLATE = 'min-h-[44px] border border-game-paper/25 bg-game-backdrop/80 text-game-paper';
const ICON_BUTTON =
  `min-w-[44px] ${PLATE} w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer active:scale-[0.97] active:opacity-75 transition-[transform,opacity] duration-[85ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber`;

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
  <header className="relative z-20 grid w-full shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 px-4">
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

    <div className={`${PLATE} flex min-w-[120px] max-w-full flex-col items-center justify-center justify-self-center rounded-xl px-3`}>
      <h2 id="confrontation-title" className="max-w-full truncate font-sans text-ios-footnote font-semibold">
        <span className="sr-only">Đối chất · </span>
        {props.husbandName}
      </h2>
      <div className="flex items-center gap-2.5">
        <TallyProgress
          totalSteps={props.totalSteps}
          currentStep={props.currentStep}
          displayStep={props.displayStep}
          phase={props.phase}
        />
        <span
          role="img"
          aria-label={`${STRIKE_LABEL}: ${strikesLeftText(props.strikesLeft, props.maxStrikes)}`}
          className="flex items-center gap-1 font-sans text-ios-caption-1 tabular-nums"
        >
          <IoEyeOutline className="h-3.5 w-3.5 text-game-amber" aria-hidden="true" />
          {strikesLeftText(props.strikesLeft, props.maxStrikes)}
        </span>
      </div>
    </div>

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
  </header>
);
