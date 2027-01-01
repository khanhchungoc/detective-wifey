import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import { IoCloseOutline, IoVolumeHighOutline, IoVolumeMuteOutline } from 'react-icons/io5';
import { STRIKE_LABEL, strikesLeftText } from '../../../../shared/strikes';

/** The close button, turns plate and sound button share one height and one surface. */
const PLATE = 'min-h-[44px] border border-game-paper/25 bg-game-backdrop/80 text-game-paper';
const ICON_BUTTON =
  `min-w-[44px] ${PLATE} w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer active:scale-[0.97] active:opacity-75 transition-[transform,opacity] duration-[85ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber`;

/** One tally mark per turn; lost turns fade. Tapping the plate explains the count. */
const TurnsPlate: React.FC<{ strikesLeft: number; maxStrikes: number; isSafePractice: boolean }> = ({
  strikesLeft,
  maxStrikes,
  isSafePractice,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  const left = Math.max(0, strikesLeft);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOutside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [isOpen]);

  return (
    <div ref={ref} className="relative justify-self-center">
      <button
        type="button"
        aria-label={`${STRIKE_LABEL}: ${strikesLeftText(strikesLeft, maxStrikes)}`}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? 'confrontation-turns-tip' : undefined}
        onClick={(event) => {
          event.stopPropagation();
          setIsOpen((open) => !open);
        }}
        className={`${PLATE} flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber`}
      >
        {Array.from({ length: maxStrikes }).map((_, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={`h-4 w-[3px] rotate-6 rounded-full ${idx < left ? 'bg-game-amber' : 'bg-game-paper/25'}`}
          />
        ))}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.p
            id="confrontation-turns-tip"
            role="tooltip"
            initial={{ opacity: 0, x: '-50%', y: prefersReducedMotion ? 0 : -4 }}
            animate={{ opacity: 1, x: '-50%', y: 0, transition: prefersReducedMotion ? REDUCED_FADE : SNAP }}
            exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
            className="absolute left-1/2 top-full mt-2 w-64 rounded-xl border border-game-paper/25 bg-game-backdrop px-4 py-3 text-center font-sans text-ios-subheadline text-game-paper shadow-lg"
          >
            {isSafePractice
              ? `Còn ${left} lượt. Đây là màn hướng dẫn nên hỏi hụt không mất lượt.`
              : `Còn ${left} lượt. Mỗi lần đối chất hụt hoặc nhập sai mã PIN mất 1 lượt. Hết lượt là bị lộ và thua.`}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export const RoomHeader: React.FC<{
  husbandName: string;
  strikesLeft: number;
  maxStrikes: number;
  isSafePractice: boolean;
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

    <h2 id="confrontation-title" className="sr-only">
      Đối chất · {props.husbandName}
    </h2>
    <TurnsPlate
      strikesLeft={props.strikesLeft}
      maxStrikes={props.maxStrikes}
      isSafePractice={props.isSafePractice}
    />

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
