import React, { useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { IoEye, IoGridOutline, IoRefreshOutline } from 'react-icons/io5';
import { StrikeBoxes } from '../../shared/ui/StrikeBoxes';
import { useDialogFocus } from '../../shared/ui/useDialogFocus';

export interface CaughtGameOverModalProps {
  isOpen: boolean;
  husbandName?: string;
  levelNumber?: number;
  maxStrikes: number;
  reason?: 'confrontation' | 'passcode' | null;
  onRestart: () => void;
  onBackToLevels?: () => void;
}

const EASE_IOS_SPRING = [0.16, 1, 0.3, 1] as const;
const EASE_EXIT = [0.4, 0, 1, 1] as const;

export const CaughtGameOverModal: React.FC<CaughtGameOverModalProps> = ({
  isOpen,
  husbandName = 'Chồng',
  levelNumber,
  maxStrikes,
  reason,
  onRestart,
  onBackToLevels,
}) => {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const handleKeyDown = useDialogFocus(isOpen, dialogRef, () => {});
  const totalStrikes = Math.max(1, maxStrikes);
  const restartLabel = levelNumber !== undefined ? `Chơi lại Màn ${levelNumber}` : 'Chơi lại màn này';
  const description =
    reason === 'passcode'
      ? `Mã PIN vừa nhập sai làm ${husbandName} chú ý. Bạn đã hết lượt.`
      : reason === 'confrontation'
        ? `Lần đối chất vừa rồi làm ${husbandName} cảnh giác. Bạn đã hết lượt.`
        : `${husbandName} đã phát hiện bạn đang lén xem điện thoại. Bạn đã hết lượt.`;

  const scrimVariants: Variants = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: { duration: shouldReduceMotion ? 0.12 : 0.18, ease: 'easeOut' },
    },
    exit: {
      opacity: 0,
      transition: { duration: shouldReduceMotion ? 0.1 : 0.15, ease: 'easeIn' },
    },
  };

  const cardVariants: Variants = {
    initial: shouldReduceMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 12, scale: 0.94 },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: shouldReduceMotion
        ? { duration: 0.14 }
        : { duration: 0.24, ease: EASE_IOS_SPRING },
    },
    exit: shouldReduceMotion
      ? { opacity: 0, transition: { duration: 0.12 } }
      : {
          opacity: 0,
          y: 8,
          scale: 0.96,
          transition: { duration: 0.16, ease: EASE_EXIT },
        },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          onKeyDown={handleKeyDown}
          variants={scrimVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="absolute inset-0 z-[110] flex items-center justify-center bg-game-backdrop/80 px-4 backdrop-blur-md select-none font-notebook [font-synthesis:none]"
        >
          <motion.div
            variants={cardVariants}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[342px] rounded-2xl border border-white/15 bg-game-dossier p-5 text-game-text shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <IoEye aria-hidden="true" className="h-11 w-11 shrink-0 text-game-crimson" />
              <h2 id={titleId} className="min-w-0 flex-1 text-ios-title-3 text-game-text">
                Chồng đã phát hiện!
              </h2>
            </div>

            <p id={descId} className="mt-3 text-ios-subheadline text-game-text-secondary">
              {description}
            </p>

            <div className="mt-4">
              <StrikeBoxes strikesLeft={0} maxStrikes={totalStrikes} surface="dark" />
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="game-btn-primary touch-target-min min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 text-ios-subheadline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-paper text-white"
              >
                <IoRefreshOutline aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{restartLabel}</span>
              </button>

              {onBackToLevels && (
                <button
                  type="button"
                  onClick={onBackToLevels}
                  className="game-btn-secondary touch-target-min min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 text-ios-subheadline font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-paper text-game-paper"
                >
                  <IoGridOutline aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>Chọn màn chơi</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
