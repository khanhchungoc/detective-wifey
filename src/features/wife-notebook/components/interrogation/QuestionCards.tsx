import React from 'react';
import { motion } from 'motion/react';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT } from '../../paperText';
import { CHOICE_STAGGER_S, NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { ConfrontationSlot } from '../../../../shared/contracts/case-schema';
import { DivorcePapersArt, WeddingRingArt } from './EndingIllustrations';

interface QuestionCardProps {
  label: string;
  /** Absent on the gather-more card, which answers no question. */
  choiceId?: string;
  slot?: ConfrontationSlot;
  testId?: string;
  index: number;
  /** Set on a closing card: picks its picture. */
  outcome?: 'divorce' | 'forgive';
  isDeckReady: boolean;
  prefersReducedMotion: boolean;
  onSelect: () => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  label,
  choiceId,
  slot,
  testId,
  index,
  outcome,
  isDeckReady,
  prefersReducedMotion,
  onSelect,
}) => {
  const EndingArt = outcome === 'divorce' ? DivorcePapersArt : WeddingRingArt;
  const restY = prefersReducedMotion ? 0 : 8;

  return (
    <motion.button
      type="button"
      data-choice-id={choiceId}
      data-choice-slot={slot}
      data-testid={testId}
      aria-label={`${index + 1}. ${label}`}
      disabled={!isDeckReady}
      onClick={(event) => {
        event.stopPropagation();
        if (isDeckReady) onSelect();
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
      className="confrontation-choice interrogation-card relative flex w-full min-h-[60px] shrink-0 cursor-pointer items-center gap-3 rounded-[3px] bg-game-paper px-4 py-3 text-left shadow-md outline-none"
    >
      <PaperSurface worn={false} />
      <span
        aria-hidden="true"
        className="confrontation-keycap relative inline-flex w-4 shrink-0 items-center justify-center font-sans text-ios-body font-semibold text-game-crimson-deep"
      >
        {index + 1}
      </span>
      <span className={`${PAPER_TEXT} relative min-w-0 flex-1 text-ios-body`}>{label}</span>
      {outcome && (
        <span className="confrontation-chevron relative shrink-0" aria-hidden="true">
          <EndingArt className="h-8 w-7" />
        </span>
      )}
    </motion.button>
  );
};
