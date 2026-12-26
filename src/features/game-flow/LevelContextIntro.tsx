import { AnimatePresence, motion } from 'motion/react';
import { IoChevronBackOutline, IoChevronForwardOutline, IoRefreshOutline } from 'react-icons/io5';
import type { CaseBriefingData, IntroDialogueBeat } from '../../shared/contracts/game-flow';
import startupHeroUrl from './assets/startup-hero.webp';
import { CTA_PRIMARY, CTA_SECONDARY } from './case-files/ctaStyles';

export const EASE_OUT_CINEMATIC = [0.22, 1, 0.36, 1] as const;

interface LevelContextIntroProps {
  briefing: CaseBriefingData;
  beat: IntroDialogueBeat;
  beatIndex: number;
  visibleLine: string;
  hiddenSuffix: string;
  canReveal: boolean;
  prefersReducedMotion: boolean;
  onBack?: () => void;
  onSkipIntro: () => void;
  onPrevBeat?: () => void;
  onAdvanceBeat: () => void;
  onRevealBeat?: () => void;
  onReplayBeat?: () => void;
  muteControl?: React.ReactNode;
}

/** Intro dialogue stage. A plain render function (no hooks), so the surface tree keeps the buttons inline. */
export function renderLevelContextIntro({
  briefing,
  beat,
  beatIndex,
  visibleLine,
  hiddenSuffix,
  canReveal,
  prefersReducedMotion,
  onBack,
  onSkipIntro,
  onPrevBeat,
  onAdvanceBeat,
  onRevealBeat,
  onReplayBeat,
  muteControl,
}: LevelContextIntroProps) {
  const totalBeats = briefing.introBeats.length;
  const tapFeedback = prefersReducedMotion ? undefined : { scale: 0.97 };
  const isFirstBeat = beatIndex === 0;
  const isLastBeat = beatIndex === totalBeats - 1;
  const wifeProfile = briefing.wifeProfile;
  const showWife = beat.speakerRole === 'wife' && Boolean(wifeProfile?.portraitUrl);
  const portraitUrl = showWife && wifeProfile ? wifeProfile.portraitUrl : briefing.husbandPortraitUrl;
  const portraitName = showWife && wifeProfile
    ? wifeProfile.displayName
    : briefing.husbandFullName ?? briefing.husbandName;
  const portraitCaption = showWife && wifeProfile ? wifeProfile.occupation : briefing.husbandOccupation;

  return (
    <motion.section
      key="intro"
      data-briefing-phase="intro"
      aria-label={`Mở đầu màn ${briefing.levelNumber}`}
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-game-backdrop text-game-text"
    >
      {/* Full-bleed atmospheric bedroom backdrop */}
      <img
        src={startupHeroUrl}
        alt=""
        aria-hidden="true"
        data-intro-backdrop="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-center opacity-35 blur-[2px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-game-backdrop/80 via-game-backdrop/45 to-game-backdrop/95"
      />

      {/* Quiet midnight top navigation */}
      <header className="relative z-10 shrink-0 px-4 py-2 md:px-6 md:py-3">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Chọn màn"
            className="touch-target-min inline-flex items-center justify-center rounded-lg text-game-text-secondary transition-colors hover:text-game-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
          >
            <IoChevronBackOutline className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            {muteControl}
            <button
              type="button"
              onClick={onSkipIntro}
              className={CTA_SECONDARY}
            >
              Bỏ qua
            </button>
          </div>
        </div>
      </header>

      {/* Portrait follows the speaker: a taped Polaroid print, same look as the briefing sheet */}
      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center px-4 py-2">
        <figure
          data-intro-portrait-stage="true"
          className="relative -rotate-2 rounded-sm bg-game-film-frame p-2.5 pb-2 shadow-2xl"
        >
          <span
            aria-hidden="true"
            className="absolute -top-3 left-1/2 z-10 h-6 w-20 -translate-x-1/2 -rotate-3 bg-game-tape/70"
          />
          <div className="relative aspect-[3/4] h-[34dvh] max-h-72 overflow-hidden bg-game-dossier">
            <AnimatePresence initial={false}>
              <motion.img
                key={portraitUrl}
                src={portraitUrl}
                alt={portraitName}
                data-intro-portrait={beat.speakerRole}
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: 'easeOut' }}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </AnimatePresence>
          </div>
          {/* w-0 + min-w-full keeps a long caption from widening the print */}
          <figcaption className="w-0 min-w-full pt-2 text-center">
            <p className="font-handwriting text-ios-headline leading-snug text-game-ink">{portraitName}</p>
            <p className="font-handwriting text-ios-caption-1 leading-snug text-game-ink-secondary">
              {portraitCaption}
            </p>
          </figcaption>
        </figure>
      </div>

      {/* Flat Bottom Dialogue Footer Band (No Nested Floating Card) */}
      <div
        data-intro-dialogue-card="true"
        className="relative z-10 w-full shrink-0 border-t border-white/10 bg-game-backdrop/95 px-4 pt-4 pb-5 md:px-6 md:py-5"
      >
        <div className="mx-auto w-full max-w-4xl">
          <div className="border-l-2 border-game-crimson pl-3.5 md:pl-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-dossier text-ios-caption-1 font-bold uppercase tracking-widest text-rose-500">
                {beat.speaker}
              </span>

              <div
                role="group"
                aria-label={`Đoạn ${beatIndex + 1} trên ${totalBeats}`}
                data-beat-progress={`${beatIndex + 1}/${totalBeats}`}
                className="flex items-center gap-1.5"
              >
                {briefing.introBeats.map((beat, index) => {
                  const isActive = index === beatIndex;
                  const isPast = index < beatIndex;
                  return (
                    <span
                      key={beat.beatId}
                      aria-hidden="true"
                      data-beat-indicator={isActive ? 'active' : isPast ? 'past' : 'upcoming'}
                      className={
                        isActive
                          ? 'h-1.5 w-1.5 rounded-full bg-game-crimson'
                          : isPast
                            ? 'h-0.5 w-3 rounded-full bg-game-text-secondary/60'
                            : 'h-0.5 w-3 rounded-full bg-white/20'
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div
              className="mt-2 min-h-[4.25rem] md:min-h-[4.75rem]"
              data-intro-line="true"
              onClick={canReveal ? onRevealBeat : onAdvanceBeat}
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={beat.beatId}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.2,
                    ease: EASE_OUT_CINEMATIC,
                  }}
                  className="font-sans text-ios-title-3 font-normal leading-snug text-game-text"
                >
                  {visibleLine}
                  {hiddenSuffix ? (
                    <span className="invisible" aria-hidden="true">
                      {hiddenSuffix}
                    </span>
                  ) : null}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <motion.button
              type="button"
              data-intro-prev-button="true"
              disabled={isFirstBeat}
              onClick={(e) => {
                e?.stopPropagation();
                if (!isFirstBeat) {
                  onPrevBeat?.();
                }
              }}
              whileTap={isFirstBeat ? undefined : tapFeedback}
              transition={{ duration: 0.12 }}
              className={
                isFirstBeat
                  ? `${CTA_SECONDARY} cursor-not-allowed opacity-40`
                  : CTA_SECONDARY
              }
            >
              <IoChevronBackOutline className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Trước</span>
            </motion.button>

            {onReplayBeat && (
              <button
                type="button"
                data-intro-replay="true"
                onClick={onReplayBeat}
                className="touch-target-min inline-flex items-center justify-center gap-1 rounded-lg px-1 font-sans text-ios-footnote font-medium text-game-text-secondary hover:text-game-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson/70"
              >
                <IoRefreshOutline className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Nghe lại</span>
              </button>
            )}

            <motion.button
              type="button"
              data-intro-advance-card="true"
              onClick={(e) => {
                e?.stopPropagation();
                onAdvanceBeat();
              }}
              whileTap={tapFeedback}
              transition={{ duration: 0.12 }}
              className={CTA_PRIMARY}
            >
              <span>{isLastBeat ? 'Xem hồ sơ' : 'Tiếp'}</span>
              <IoChevronForwardOutline className="h-4 w-4 shrink-0" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
