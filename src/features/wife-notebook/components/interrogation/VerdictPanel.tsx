import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { IoLockOpenOutline, IoShareSocialOutline } from 'react-icons/io5';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import { PaperSurface } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_STRONG } from '../../paperText';
import { POP, REDUCED_FADE } from '../../confrontationMotion';
import type { ScriptedConfrontationState } from '../../confrontationEngine';
import { ActionButton } from '../../../../shared/ui/ActionButton';
import { ScrollBox } from './ScrollBox';
import { NicknameHighlight, StarRating } from './VerdictAwards';
import { getAdvanceLabel, NO_NEXT_LEVEL_NOTE, VERDICT_STAMP_LABELS } from './verdictLabels';

const STAMP_TILT = -3;
const CORNER_TILT = -15;
/** Round seal centred on the upper left corner of the photo. No fill, so the picture shows through. */
const STAMP_CORNER =
  'absolute -left-5 -top-5 flex h-[88px] w-[88px] items-center justify-center rounded-full border-[3px] px-1 text-center leading-tight outline-2 -outline-offset-[7px] outline-game-crimson-deep [outline-style:solid] text-ios-footnote';
const STAMP_STRIP = 'w-max rounded-sm border-2 bg-game-paper/90 px-3 py-1.5 text-ios-headline';
const PHOTO_SIZE = 128;
/** REST_HEIGHT is the room the panel takes in the layout, so the husband keeps his size. LEAD_HEIGHT leaves 60% of the screen as paper over him. */
const REST_HEIGHT = 'h-[38dvh] short:h-[42dvh]';
const LEAD_HEIGHT = 'h-[calc(100%-60dvh)]';
const HEADER_GAP = 8;

const VerdictSheet: React.FC<
  React.PropsWithChildren<{ session: ScriptedConfrontationState; prefersReducedMotion: boolean }>
> = ({ session, prefersReducedMotion, children }) => {
  const tilt = session.culprit ? CORNER_TILT : STAMP_TILT;
  return (
  <div className="relative flex-1 rounded-[2px] bg-game-paper px-5 py-4 text-center shadow-lg short:py-3">
    <PaperSurface worn={false} />
    <div className="relative">
      <div className={`relative mx-auto w-fit ${session.culprit ? 'mt-2' : ''}`}>
        {session.culprit && (
          <figure data-verdict-culprit className="w-fit -rotate-2 rounded-[2px] bg-game-film-frame p-1.5 shadow-md">
            <ContactAvatar name={session.culprit.name} avatarIndex={session.culprit.avatarIndex} shape="square" size={PHOTO_SIZE} />
            <figcaption className={`${PAPER_TEXT_STRONG} pt-1 text-ios-footnote`}>{session.culprit.name}</figcaption>
          </figure>
        )}
        <motion.p
          data-testid="confrontation-verdict-stamp"
          className={`border-game-crimson-deep font-dossier font-black uppercase text-game-crimson-deep [-webkit-text-stroke:0.6px_currentColor] ${session.culprit ? STAMP_CORNER : STAMP_STRIP}`}
          initial={prefersReducedMotion ? { opacity: 0, rotate: tilt } : { opacity: 0, scale: 1.9, rotate: tilt }}
          animate={{ opacity: 1, scale: 1, rotate: tilt }}
          transition={prefersReducedMotion ? REDUCED_FADE : POP}
        >
          {VERDICT_STAMP_LABELS[session.verdict]}
        </motion.p>
      </div>
      <StarRating stars={session.stars} prefersReducedMotion={prefersReducedMotion} />
      {session.wifeTitle && <NicknameHighlight title={session.wifeTitle} />}
      {session.narrativeRoast && (
        <p className={`${PAPER_TEXT} mt-3 border-t border-game-ink/15 pt-3 text-left text-ios-footnote`}>
          &ldquo;{session.narrativeRoast}&rdquo;
        </p>
      )}
      {children}
    </div>
  </div>
  );
};

/**
 * Distance from just below the room header to the bottom of `box`: how tall the sheet layer must be
 * so it can slide up over the husband. Uses layout offsets, so entrance transforms do not skew it.
 */
function useSheetReach(): [React.RefObject<HTMLDivElement | null>, number | undefined] {
  const boxRef = useRef<HTMLDivElement>(null);
  const [reach, setReach] = useState<number>();
  useLayoutEffect(() => {
    const box = boxRef.current;
    const frame = box?.closest<HTMLElement>('[data-room-frame]');
    const header = frame?.querySelector<HTMLElement>('header');
    if (!box || !frame || !header) return undefined;
    const topInFrame = (element: HTMLElement) => {
      let top = 0;
      for (let node: HTMLElement | null = element; node && node !== frame; node = node.offsetParent as HTMLElement | null) {
        top += node.offsetTop;
      }
      return top;
    };
    const measure = () =>
      setReach(topInFrame(box) + box.offsetHeight - topInFrame(header) - header.offsetHeight - HEADER_GAP);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return [boxRef, reach];
}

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
  const [boxRef, reach] = useSheetReach();
  return (
  <div className="space-y-3 pt-2">
    {/* The box holds the resting height. The layer inside reaches up to the header; scrolling it
        slides the paper over the husband and back. Only the paper takes touches, so the rest stays usable. */}
    <div ref={boxRef} className={`relative ${REST_HEIGHT}`}>
      <ScrollBox
        // Remount once measured: scroll snap would otherwise stay on the paper and start it raised.
        key={reach === undefined ? 'measuring' : 'ready'}
        role="region"
        aria-label="Kết quả thẩm vấn"
        tabIndex={0}
        className="pointer-events-none !absolute inset-x-0 bottom-0 h-full snap-y snap-mandatory rounded-[2px] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-amber"
        style={{ height: reach }}
      >
        {/* Transparent lead-in: its height is how far the paper travels. */}
        <div aria-hidden="true" className={`snap-start ${LEAD_HEIGHT}`} />
        <div className="pointer-events-auto flex min-h-full snap-start flex-col">
          <VerdictSheet session={session} prefersReducedMotion={prefersReducedMotion}>
            {showConfession && session.husbandLine && (
              <p className={`${PAPER_TEXT} mt-3 hidden select-text border-t border-game-ink/15 pt-3 text-left text-ios-subheadline short:block`}>
                <span className="text-game-crimson-deep">{session.husbandName} : </span>
                &ldquo;{session.husbandLine}&rdquo;
              </p>
            )}
          </VerdictSheet>
        </div>
      </ScrollBox>
    </div>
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
