import React, { useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { IoGridOutline, IoRefreshOutline, IoWarningOutline } from 'react-icons/io5';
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
  const meterLabel = reason === 'passcode' ? 'Lượt mở khóa' : 'Mức nghi ngờ';
  const description =
    reason === 'passcode'
      ? `${husbandName} đã phát hiện bạn đang lén mở khóa điện thoại. Đã hết lượt thử mật khẩu, màn chơi sẽ được khởi động lại.`
      : reason === 'confrontation'
        ? `${husbandName} đã phát hiện bạn đang lén xem điện thoại. Đã hết lượt đối chất, màn chơi sẽ được khởi động lại.`
        : `${husbandName} đã phát hiện bạn đang lén xem điện thoại. Đã hết lượt nghi ngờ, màn chơi sẽ được khởi động lại.`;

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
          className="absolute inset-0 z-[110] flex items-center justify-center bg-game-backdrop/80 px-4 backdrop-blur-md select-none font-sans"
        >
          <motion.div
            variants={cardVariants}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[342px] rounded-2xl border border-white/15 border-t-4 border-t-game-crimson bg-game-dossier p-5 text-game-text shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-game-crimson/35 bg-game-crimson/15 text-game-crimson">
                <IoWarningOutline aria-hidden="true" className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-ios-caption-2 font-bold uppercase tracking-[0.14em] text-game-crimson">
                  BỊ PHÁT HIỆN
                </span>
                <h2 id={titleId} className="mt-0.5 text-ios-title-3 font-bold text-game-text">
                  Chồng đã phát hiện!
                </h2>
              </div>
            </div>

            <p id={descId} className="mt-3 text-ios-subheadline leading-relaxed text-game-text-secondary">
              {description}
            </p>

            <div className="mt-4 rounded-xl border border-game-crimson/25 bg-game-elevated p-3 space-y-2">
              <div className="flex items-center justify-between text-ios-caption-1">
                <span className="font-medium text-game-text-secondary">{meterLabel}</span>
                <span className="tabular-nums font-bold text-game-crimson">
                  {totalStrikes}/{totalStrikes}
                </span>
              </div>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: totalStrikes }).map((_, idx) => (
                  <div key={idx} className="h-2 flex-1 rounded-sm bg-game-crimson" />
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="game-btn-primary touch-target-min min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-ios-headline text-game-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
              >
                <IoRefreshOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                <span>{restartLabel}</span>
              </button>

              {onBackToLevels && (
                <button
                  type="button"
                  onClick={onBackToLevels}
                  className="game-btn-secondary touch-target-min min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-ios-subheadline font-semibold text-game-text-secondary hover:text-game-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                >
                  <IoGridOutline aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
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
