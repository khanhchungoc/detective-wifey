import React from 'react';
import { motion } from 'motion/react';
import { INK_TEXT, PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { CHOICE_STAGGER_S, NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { ActiveConfrontationChoice } from '../../confrontationEngine';
import { DivorcePapersArt, WeddingRingArt } from './EndingIllustrations';

const TILT_DEG = 0.6;

interface QuestionCardProps {
  choice: ActiveConfrontationChoice;
  index: number;
  isEnding: boolean;
  isDeckReady: boolean;
  prefersReducedMotion: boolean;
  onSelect: (choice: ActiveConfrontationChoice) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  choice,
  index,
  isEnding,
  isDeckReady,
  prefersReducedMotion,
  onSelect,
}) => {
  const label = choice.cardLabel ?? choice.wifeLine;
  const tilt = index % 2 === 0 ? -TILT_DEG : TILT_DEG;
  const EndingArt = choice.slot === 'left' ? DivorcePapersArt : WeddingRingArt;
  const restY = prefersReducedMotion ? 0 : 8;

  return (
    <motion.button
      type="button"
      data-choice-id={choice.choiceId}
      data-choice-slot={choice.slot}
      aria-label={`${index + 1}. ${label}`}
      disabled={!isDeckReady}
      onClick={(event) => {
        event.stopPropagation();
        if (isDeckReady) onSelect(choice);
      }}
      initial={{ opacity: 0, y: restY, rotate: tilt }}
      animate={
        isDeckReady
          ? {
              opacity: 1,
              y: 0,
              rotate: tilt,
              transition: prefersReducedMotion
                ? REDUCED_FADE
                : { ...SNAP, delay: Math.min(index, 3) * CHOICE_STAGGER_S },
            }
          : { opacity: 0, y: restY, rotate: tilt }
      }
      exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
      className="confrontation-choice interrogation-card relative flex w-full min-h-[48px] shrink-0 cursor-pointer items-center gap-2.5 rounded-[3px] bg-game-paper px-3 py-2.5 text-left short:py-1.5 shadow-md outline-none"
    >
      <PaperSurface />
      <span
        aria-hidden="true"
        className="confrontation-keycap relative inline-flex h-7 w-7 shrink-0 items-center justify-center self-start rounded-full font-handwriting text-ios-title-3 text-game-crimson-deep"
      >
        {index + 1}
      </span>
      <span className={`${INK_TEXT} relative min-w-0 flex-1 text-ios-footnote`}>{label}</span>
      {isEnding && (
        <span className="confrontation-chevron relative shrink-0" aria-hidden="true">
          <EndingArt className="h-14 w-12 short:h-10 short:w-8" />
        </span>
      )}
    </motion.button>
  );
};
