import React from 'react';
import { motion } from 'motion/react';
import { IoLockOpenOutline, IoShareSocialOutline, IoStar, IoTrophyOutline } from 'react-icons/io5';
import { CoffeeRing, INK_TEXT, INK_TEXT_STRONG, PaperSurface, Staple } from '../../../../shared/ui/DossierFolderParts';
import { POP, REDUCED_FADE } from '../../confrontationMotion';
import type { ScriptedConfrontationState } from '../../confrontationEngine';
import { ActionButton } from './ActionButton';
import { ScrollBox } from './ScrollBox';
import { getAdvanceLabel, VERDICT_STAMP_LABELS } from './verdictLabels';

const STAMP_TILT = -6;

const VerdictSheet: React.FC<{ session: ScriptedConfrontationState; prefersReducedMotion: boolean }> = ({
  session,
  prefersReducedMotion,
}) => (
  <div className="relative rounded-[2px] bg-game-paper px-3.5 pt-3 pb-3 text-center shadow-lg">
    <PaperSurface crease />
    <Staple className="absolute -top-1 left-4 h-3.5 w-10 -rotate-6" />
    <CoffeeRing className="absolute -right-2 bottom-1 h-16 w-16" />
    <div className="relative space-y-2">
      <motion.p
        data-testid="confrontation-verdict-stamp"
        className="mx-auto w-fit max-w-full rounded-sm border-4 border-double border-game-crimson-deep px-3 py-1 font-dossier text-ios-title-3 short:text-ios-headline font-extrabold uppercase text-game-crimson-deep"
        initial={prefersReducedMotion ? { opacity: 0, rotate: STAMP_TILT } : { opacity: 0, scale: 1.9, rotate: STAMP_TILT }}
        animate={{ opacity: 1, scale: 1, rotate: STAMP_TILT }}
        transition={prefersReducedMotion ? REDUCED_FADE : POP}
      >
        {VERDICT_STAMP_LABELS[session.verdict]}
      </motion.p>
      <div className="flex items-center justify-center gap-1.5 text-game-crimson-deep" role="img" aria-label="3 trên 3 sao">
        {Array.from({ length: 3 }).map((_, idx) => (
          <IoStar key={idx} className="h-5 w-5" aria-hidden="true" />
        ))}
      </div>
      {session.wifeTitle && (
        <p className={`${INK_TEXT_STRONG} flex items-center justify-center gap-1.5 text-ios-callout uppercase`}>
          <IoTrophyOutline className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{session.wifeTitle}</span>
        </p>
      )}
      {session.narrativeRoast && (
        <p className={`${INK_TEXT} border-t border-dashed border-game-ink/30 pt-2 text-left text-ios-footnote`}>
          &ldquo;{session.narrativeRoast}&rdquo;
        </p>
      )}
    </div>
  </div>
);

export const VerdictPanel: React.FC<{
  session: ScriptedConfrontationState;
  prefersReducedMotion: boolean;
  onForgiveAndAdvance?: () => void;
  onShareRoastCard?: () => void;
}> = ({ session, prefersReducedMotion, onForgiveAndAdvance, onShareRoastCard }) => (
  <div className="space-y-2.5">
    <ScrollBox className="max-h-[36dvh] pt-1 short:max-h-[33dvh]">
      <VerdictSheet session={session} prefersReducedMotion={prefersReducedMotion} />
    </ScrollBox>
    {onShareRoastCard && (
      <ActionButton variant="secondary" icon={IoShareSocialOutline} onClick={onShareRoastCard}>
        Tạo thẻ Roast khoe MXH
      </ActionButton>
    )}
    <ActionButton icon={IoLockOpenOutline} onClick={onForgiveAndAdvance}>
      {getAdvanceLabel(session.verdict, session.selectedEndingOutcome)}
    </ActionButton>
  </div>
);
