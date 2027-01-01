import React from 'react';
import { motion } from 'motion/react';
import { IoLockOpenOutline, IoShareSocialOutline, IoStar, IoStarOutline } from 'react-icons/io5';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_STRONG } from '../../paperText';
import { POP, REDUCED_FADE } from '../../confrontationMotion';
import type { ScriptedConfrontationState } from '../../confrontationEngine';
import { ActionButton } from '../../../../shared/ui/ActionButton';
import { ScrollBox } from './ScrollBox';
import { getAdvanceLabel, NO_NEXT_LEVEL_NOTE, VERDICT_STAMP_LABELS } from './verdictLabels';

const STAMP_TILT = -3;
const CORNER_TILT = -15;
/** Round seal centred on the upper left corner of the photo. No fill, so the picture shows through. */
const STAMP_CORNER =
  'absolute -left-[52px] -top-[52px] flex h-[104px] w-[104px] items-center justify-center rounded-full border-[3px] px-1.5 text-center leading-tight outline-2 -outline-offset-8 outline-game-crimson-deep [outline-style:solid]';
const STAMP_STRIP = 'w-max rounded-sm border-2 bg-game-paper/90 px-3 py-1.5';
const PHOTO_SIZE = 128;

const VerdictSheet: React.FC<{ session: ScriptedConfrontationState; prefersReducedMotion: boolean }> = ({
  session,
  prefersReducedMotion,
}) => {
  const tilt = session.culprit ? CORNER_TILT : STAMP_TILT;
  return (
  <div className="relative rounded-[2px] bg-game-paper px-5 py-4 text-center shadow-lg short:py-3">
    <PaperSurface worn={false} />
    <div className="relative">
      <div className={`relative mx-auto w-fit ${session.culprit ? 'mt-10' : ''}`}>
        {session.culprit && (
          <figure data-verdict-culprit className="w-fit -rotate-2 rounded-[2px] bg-game-film-frame p-1.5 shadow-md">
            <ContactAvatar name={session.culprit.name} avatarIndex={session.culprit.avatarIndex} shape="square" size={PHOTO_SIZE} />
            <figcaption className={`${PAPER_TEXT_STRONG} pt-1 text-ios-footnote`}>{session.culprit.name}</figcaption>
          </figure>
        )}
        <motion.p
          data-testid="confrontation-verdict-stamp"
          className={`border-game-crimson-deep font-dossier text-ios-headline short:text-ios-subheadline font-black uppercase text-game-crimson-deep [-webkit-text-stroke:0.6px_currentColor] ${session.culprit ? STAMP_CORNER : STAMP_STRIP}`}
          initial={prefersReducedMotion ? { opacity: 0, rotate: tilt } : { opacity: 0, scale: 1.9, rotate: tilt }}
          animate={{ opacity: 1, scale: 1, rotate: tilt }}
          transition={prefersReducedMotion ? REDUCED_FADE : POP}
        >
          {VERDICT_STAMP_LABELS[session.verdict]}
        </motion.p>
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5 text-game-crimson-deep" role="img" aria-label={`${session.stars} trên 3 sao`}>
        {Array.from({ length: 3 }).map((_, idx) => {
          const Star = idx < session.stars ? IoStar : IoStarOutline;
          return <Star key={idx} className="h-5 w-5" aria-hidden="true" />;
        })}
      </div>
      {session.wifeTitle && (
        <p className={`${PAPER_TEXT_STRONG} mt-2 text-ios-headline`}>{session.wifeTitle}</p>
      )}
      {session.narrativeRoast && (
        <p className={`${PAPER_TEXT} mt-3 border-t border-game-ink/15 pt-3 text-left text-ios-footnote`}>
          &ldquo;{session.narrativeRoast}&rdquo;
        </p>
      )}
    </div>
  </div>
  );
};

export const VerdictPanel: React.FC<{
  session: ScriptedConfrontationState;
  prefersReducedMotion: boolean;
  onForgiveAndAdvance?: () => void;
  onShareRoastCard?: () => void;
  hasNextLevel?: boolean;
  showConfession?: boolean;
}> = ({ session, prefersReducedMotion, onForgiveAndAdvance, onShareRoastCard, hasNextLevel = true, showConfession }) => {
  // Level 0 keeps its own wording.
  const isLastCase = !hasNextLevel && session.levelNumber !== 0;
  return (
  <div className="space-y-3 pt-2">
    <ScrollBox className="max-h-[38dvh] short:max-h-[42dvh]">
      <VerdictSheet session={session} prefersReducedMotion={prefersReducedMotion} />
      {showConfession && session.husbandLine && (
        <div className="relative mt-2 hidden rounded-[2px] bg-game-paper px-5 py-3 short:block">
          <PaperSurface worn={false} />
          <p className={`${PAPER_TEXT} relative select-text text-ios-subheadline`}>
            <span className="text-game-crimson-deep">{session.husbandName} : </span>
            &ldquo;{session.husbandLine}&rdquo;
          </p>
        </div>
      )}
    </ScrollBox>
    {onShareRoastCard && (
      <ActionButton variant="secondary" icon={IoShareSocialOutline} onClick={onShareRoastCard}>
        Tạo thẻ Roast khoe MXH
      </ActionButton>
    )}
    {isLastCase && (
      <p className="text-center font-sans text-ios-footnote text-game-text-secondary">{NO_NEXT_LEVEL_NOTE}</p>
    )}
    <ActionButton icon={IoLockOpenOutline} onClick={onForgiveAndAdvance}>
      {getAdvanceLabel(session.verdict, session.selectedEndingOutcome, !isLastCase)}
    </ActionButton>
  </div>
  );
};
