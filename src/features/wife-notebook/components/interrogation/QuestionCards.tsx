import React from 'react';
import { motion } from 'motion/react';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT } from '../../paperText';
import { CHOICE_STAGGER_S, NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { ActiveConfrontationChoice } from '../../confrontationEngine';
import { DivorcePapersArt, WeddingRingArt } from './EndingIllustrations';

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
      initial={{ opacity: 0, y: restY }}
      animate={
        isDeckReady
          ? {
              opacity: 1,
              y: 0,
              transition: prefersReducedMotion
                ? REDUCED_FADE
                : { ...SNAP, delay: Math.min(index, 3) * CHOICE_STAGGER_S },
            }
          : { opacity: 0, y: restY }
      }
      exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
      className="confrontation-choice interrogation-card relative flex w-full min-h-[48px] shrink-0 cursor-pointer items-center gap-3 rounded-[3px] bg-game-paper px-4 py-3 text-left short:py-2 shadow-md outline-none"
    >
      <PaperSurface worn={false} />
      <span
        aria-hidden="true"
        className="confrontation-keycap relative inline-flex w-4 shrink-0 items-center justify-center font-sans text-ios-callout font-semibold text-game-crimson-deep"
      >
        {index + 1}
      </span>
      <span className={`${PAPER_TEXT} relative min-w-0 flex-1 text-ios-subheadline`}>{label}</span>
      {isEnding && (
        <span className="confrontation-chevron relative shrink-0" aria-hidden="true">
          <EndingArt className="h-14 w-12 short:h-10 short:w-8" />
        </span>
      )}
    </motion.button>
  );
};
