import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  IoChevronBackOutline,
  IoChevronDownOutline,
  IoPhonePortraitOutline,
} from 'react-icons/io5';
import type { CaseBriefingData } from '../../shared/contracts/game-flow';
import {
  buildTextProgressTable,
  computeRevealedCharCount,
  type ActiveAudioPlayback,
  type SpeechAudioPlayer,
} from '../../shared/audio/speechAudioPlayer';
import { hasIntroAudioManifest, introAudioPlayer } from './introAudio';
import { holdMusicLow } from '../../shared/audio/gameAudio';
import { CTA_PRIMARY } from './case-files/ctaStyles';
import { EASE_OUT_CINEMATIC, renderLevelContextIntro } from './LevelContextIntro';
import { MuteToggle } from './MuteToggle';
import {
  INK_TEXT,
  INK_TEXT_SOFT,
  INK_TEXT_STRONG,
  InkFilterDefs,
  PaperSurface,
  RubberStamp,
} from './case-files/FolderParts';

export interface LevelContextBriefingProps {
  briefing: CaseBriefingData;
  mode: 'entry' | 'recall';
  isMuted?: boolean;
  /** Shows a sound button in the headers when this case has voice. */
  onToggleMute?: () => void;
  audioPlayer?: SpeechAudioPlayer;
  onBack?: () => void;
  onStartInvestigation?: () => void;
  onClose?: () => void;
}

export interface BriefingFlowState {
  phase: 'intro' | 'briefing';
  beatIndex: number;
}

export type BriefingFlowAction =
  | { type: 'advance'; totalBeats: number }
  | { type: 'prev' }
  | { type: 'skip' }
  | { type: 'reset'; mode: 'entry' | 'recall'; totalBeats: number };

export function createInitialBriefingState(
  mode: 'entry' | 'recall',
  totalBeats: number,
): BriefingFlowState {
  if (mode === 'entry' && totalBeats > 0) {
    return { phase: 'intro', beatIndex: 0 };
  }
  return { phase: 'briefing', beatIndex: 0 };
}

export function reduceBriefingFlowState(
  state: BriefingFlowState,
  action: BriefingFlowAction,
): BriefingFlowState {
  switch (action.type) {
    case 'reset':
      return createInitialBriefingState(action.mode, action.totalBeats);
    case 'skip':
      return { phase: 'briefing', beatIndex: state.beatIndex };
    case 'prev': {
      if (state.phase !== 'intro') return state;
      return { phase: 'intro', beatIndex: Math.max(0, state.beatIndex - 1) };
    }
    case 'advance': {
      if (state.phase !== 'intro') return state;
      const nextIndex = state.beatIndex + 1;
      if (nextIndex >= action.totalBeats) {
        return { phase: 'briefing', beatIndex: state.beatIndex };
      }
      return { phase: 'intro', beatIndex: nextIndex };
    }
    default:
      return state;
  }
}

export interface LevelContextBriefingSurfaceProps extends LevelContextBriefingProps {
  flowState: BriefingFlowState;
  onAdvanceBeat: () => void;
  onPrevBeat?: () => void;
  onSkipIntro: () => void;
  prefersReducedMotion?: boolean;
  revealedCharCount?: number;
  onRevealBeat?: () => void;
  /** Present only while the current line has voice and sound is on. */
  onReplayBeat?: () => void;
}

function briefingRules({ levelNumber, allowedStrikes, hasPinLocks }: CaseBriefingData): string | null {
  if (levelNumber === 0) return 'Màn hướng dẫn: đối chất sai không bị trừ lượt.';
  if (allowedStrikes === undefined) return null;
  return `Sai ${allowedStrikes} lần là bị lộ${hasPinLocks ? ', tính cả nhập sai mã PIN' : ''}.`;
}

const BriefingDisclosure: React.FC<{
  title: string;
  dataAttr: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, dataAttr, defaultOpen = false, children }) => (
  <details
    {...{ [`data-briefing-${dataAttr}`]: 'true' }}
    open={defaultOpen}
    className="group rounded-md border border-game-ink/40"
  >
    <summary
      className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md px-4 py-2 text-ios-caption-1 uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson [&::-webkit-details-marker]:hidden ${INK_TEXT_SOFT}`}
    >
      {title}
      <IoChevronDownOutline className="h-4 w-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="px-4 pb-3 pt-1">{children}</div>
  </details>
);

export const LevelContextBriefingSurface: React.FC<LevelContextBriefingSurfaceProps> = ({
  briefing,
  mode,
  flowState,
  onBack,
  onStartInvestigation,
  onClose,
  onAdvanceBeat,
  onPrevBeat,
  onSkipIntro,
  prefersReducedMotion = false,
  revealedCharCount,
  onRevealBeat,
  onReplayBeat,
  isMuted = false,
  onToggleMute,
}) => {
  const rules = briefingRules(briefing);
  const muteControl =
    onToggleMute && hasIntroAudioManifest(briefing.caseId) ? (
      <MuteToggle isMuted={isMuted} onToggle={onToggleMute} />
    ) : null;
  const totalBeats = briefing.introBeats.length;
  const tapFeedback = prefersReducedMotion ? undefined : { scale: 0.97 };
  const husbandDisplayName = briefing.husbandFullName ?? briefing.husbandName;
  const personaTraits = briefing.personaTraits?.slice(0, 3) ?? [];
  const wifeProfile = briefing.wifeProfile;

  const primaryAction =
    mode === 'recall' ? (
      <motion.button
        type="button"
        onClick={onClose}
        whileTap={tapFeedback}
        transition={{ duration: 0.12 }}
        className={`${CTA_PRIMARY} w-full`}
      >
        Đóng
      </motion.button>
    ) : (
      <motion.button
        type="button"
        onClick={onStartInvestigation}
        whileTap={tapFeedback}
        transition={{ duration: 0.12 }}
        className={`${CTA_PRIMARY} w-full`}
      >
        <IoPhonePortraitOutline className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span>Bắt đầu điều tra</span>
      </motion.button>
    );

  const briefingContent = (
    <motion.article
      data-briefing-sheet="true"
      initial={prefersReducedMotion || mode === 'recall' ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion || mode === 'recall' ? { duration: 0 } : { duration: 0.22, ease: EASE_OUT_CINEMATIC }}
      className="relative mx-auto mt-3 flex w-full max-w-2xl flex-col gap-6 isolate overflow-hidden rounded-md border border-game-paper-border bg-game-paper px-5 pb-7 pt-6 text-game-ink shadow-xl"
    >
      <InkFilterDefs />
      <PaperSurface crease behind />
      {/* Rubber stamp accent (decorative; level number is also in the title) */}
      <RubberStamp
        tone="red"
        dataAttrs={{ 'aria-hidden': 'true' }}
        className="pointer-events-none absolute right-4 top-4 rotate-6 tracking-widest opacity-80"
      >
        Màn {briefing.levelNumber}
      </RubberStamp>

      {/* Photo taped to the sheet + compact identity line */}
      <div className="flex items-end gap-4 pr-16">
        <div className="relative shrink-0">
          <span
            aria-hidden="true"
            className="absolute -top-2 left-1/2 z-10 h-4 w-12 -translate-x-1/2 -rotate-3 bg-game-tape/70"
          />
          <img
            src={briefing.husbandPortraitUrl}
            alt={husbandDisplayName}
            data-briefing-portrait="husband"
            className="aspect-[3/4] w-24 rounded-sm border-4 border-game-film-frame bg-game-paper-slip object-cover object-center shadow-md"
          />
        </div>
        <p
          data-briefing-identity="true"
          className={`min-w-0 pb-1 text-ios-subheadline ${INK_TEXT}`}
        >
          <span className="block uppercase">{husbandDisplayName}</span>
          {typeof briefing.husbandAge === 'number' && (
            <span className="block tabular-nums">{briefing.husbandAge} tuổi</span>
          )}
          <span className="block text-balance">{briefing.husbandOccupation}</span>
        </p>
      </div>

      <h3
        data-briefing-hook="true"
        className={`text-ios-title-3 leading-snug ${INK_TEXT_STRONG}`}
      >
        {briefing.hookQuestion}
      </h3>

      <section data-briefing-alibi="true">
        <p className={`text-ios-caption-1 uppercase tracking-wide ${INK_TEXT_SOFT}`}>
          Lời khai tối nay
        </p>
        <p className={`mt-2 text-ios-subheadline leading-relaxed ${INK_TEXT}`}>
          &ldquo;{briefing.statedAlibi}&rdquo;
        </p>
      </section>

      <section data-briefing-suspicion="true">
        <p className={`text-ios-caption-1 uppercase tracking-wide ${INK_TEXT_SOFT}`}>
          Nghi vấn
        </p>
        <p className={`mt-2 text-ios-subheadline leading-relaxed ${INK_TEXT}`}>
          {briefing.suspicionHook}
        </p>
      </section>

      {rules && (
        <p data-briefing-rules="true" className={`text-ios-footnote leading-snug ${INK_TEXT}`}>
          {rules}
        </p>
      )}

      <BriefingDisclosure title="Cách chơi" dataAttr="mission" defaultOpen={briefing.levelNumber === 0}>
        <ol className={`list-decimal space-y-1 pl-5 text-ios-subheadline leading-relaxed ${INK_TEXT}`}>
          <li>Nhấn giữ chi tiết đáng ngờ để ghim</li>
          <li>Nối các thẻ khớp nhau trên bảng bằng chứng</li>
          <li>Đối chất</li>
        </ol>
      </BriefingDisclosure>

      {(personaTraits.length > 0 || wifeProfile) && (
        <BriefingDisclosure title="Hồ sơ hai vợ chồng" dataAttr="profiles">
          <div className="flex flex-col gap-6">
            {personaTraits.length > 0 && (
              <section data-briefing-persona="true">
                <p className={`text-ios-caption-1 uppercase tracking-wide ${INK_TEXT_SOFT}`}>
                  Hồ sơ nhân vật
                </p>
                <ul className="mt-2 space-y-2">
                  {personaTraits.map((trait) => (
                    <li
                      key={trait}
                      className={`flex items-start gap-2.5 text-ios-subheadline leading-relaxed ${INK_TEXT}`}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-1 shrink-0 rounded-full bg-game-ink-secondary"
                      />
                      <span>{trait}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {wifeProfile && (
              <section data-briefing-wife-profile="true">
                <p className={`text-ios-caption-1 uppercase tracking-wide ${INK_TEXT_SOFT}`}>
                  Hồ sơ người vợ
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={wifeProfile.portraitUrl}
                    alt={wifeProfile.displayName}
                    className="aspect-[3/4] w-12 shrink-0 rounded-sm border-2 border-game-film-frame bg-game-paper-slip object-cover object-center shadow-sm"
                  />
                  <p className={`min-w-0 flex-1 text-ios-subheadline ${INK_TEXT}`}>
                    <span className="block uppercase tabular-nums">
                      {wifeProfile.displayName} · {wifeProfile.age} tuổi
                    </span>
                    <span className="block">{wifeProfile.occupation}</span>
                  </p>
                </div>
                {wifeProfile.anchors.length > 0 && (
                  <ul data-briefing-wife-anchor="true" className="mt-3 space-y-2">
                    {wifeProfile.anchors.map((anchor) => (
                      <li
                        key={anchor}
                        className={`flex items-start gap-2.5 text-ios-subheadline leading-relaxed ${INK_TEXT}`}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-game-ink-secondary"
                        />
                        <span>{anchor}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </BriefingDisclosure>
      )}
    </motion.article>
  );

  // Recall mode: read-only modal overlay (steady non-blur scrim avoids Blink backdrop-filter flicker)
  if (mode === 'recall') {
    return (
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-briefing-recall-title"
        data-briefing-phase="recall"
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
        className="fixed inset-0 z-[90] flex items-center justify-center bg-game-backdrop/90 p-4 md:p-6"
      >
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: EASE_OUT_CINEMATIC }}
          className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-game-canvas text-game-text shadow-2xl"
        >
          <header className="shrink-0 border-b border-white/10 bg-game-backdrop px-5 py-3">
            <h1
              id="case-briefing-recall-title"
              className="truncate font-dossier text-ios-subheadline font-bold text-game-text"
            >
              {briefing.levelTitle}
            </h1>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-7 md:py-6">
            {briefingContent}
          </div>

          <footer className="shrink-0 border-t border-white/10 bg-game-backdrop px-5 py-3">
            <div className="mx-auto w-full max-w-sm">{primaryAction}</div>
          </footer>
        </motion.div>
      </motion.div>
    );
  }

  const isIntroPhase = flowState.phase === 'intro' && totalBeats > 0;
  const safeIndex = Math.min(flowState.beatIndex, Math.max(totalBeats - 1, 0));
  const currentBeat = isIntroPhase ? briefing.introBeats[safeIndex] : null;
  const beatChars = currentBeat ? Array.from(currentBeat.line) : [];
  const effectiveRevealed =
    revealedCharCount === undefined
      ? beatChars.length
      : Math.max(0, Math.min(beatChars.length, revealedCharCount));
  const visibleLine = currentBeat ? beatChars.slice(0, effectiveRevealed).join('') : '';
  const hiddenSuffix = currentBeat ? beatChars.slice(effectiveRevealed).join('') : '';
  return (
    <AnimatePresence mode="wait">
      {isIntroPhase && currentBeat ? (
        renderLevelContextIntro({
          briefing,
          beat: currentBeat,
          beatIndex: safeIndex,
          visibleLine,
          hiddenSuffix,
          canReveal: effectiveRevealed < beatChars.length,
          prefersReducedMotion,
          onBack,
          onSkipIntro,
          onPrevBeat,
          onAdvanceBeat,
          onRevealBeat,
          onReplayBeat,
          muteControl,
        })
      ) : (
        <motion.section
          key="briefing"
          data-briefing-phase="briefing"
          aria-labelledby="case-briefing-entry-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
          className="flex h-[100dvh] w-full flex-col overflow-hidden bg-game-canvas text-game-text"
        >
          <header className="shrink-0 border-b border-white/10 bg-game-backdrop px-4 py-2 md:px-6">
            <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                aria-label="Chọn màn"
                className="touch-target-min inline-flex items-center justify-center rounded-lg text-game-text-secondary transition-colors hover:text-game-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
              >
                <IoChevronBackOutline className="h-5 w-5 shrink-0" aria-hidden="true" />
              </button>

              <h1
                id="case-briefing-entry-title"
                className="truncate px-2 font-dossier text-ios-subheadline font-bold text-game-text"
              >
                {briefing.levelTitle}
              </h1>

              {muteControl ?? <span className="w-11 shrink-0" aria-hidden="true" />}
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-8">
            {briefingContent}
          </div>

          <footer className="shrink-0 border-t border-white/10 bg-game-backdrop px-4 py-3 md:px-6">
            <div className="mx-auto w-full max-w-sm">{primaryAction}</div>
          </footer>
        </motion.section>
      )}
    </AnimatePresence>
  );
};

const FALLBACK_CHAR_MS = 22;
const FALLBACK_MAX_MS = 1600;

export const LevelContextBriefing: React.FC<LevelContextBriefingProps> = ({
  briefing,
  mode,
  isMuted = false,
  onToggleMute,
  audioPlayer = introAudioPlayer,
  onBack,
  onStartInvestigation,
  onClose,
}) => {
  const isBrowser = typeof window !== 'undefined';
  const prefersReducedMotion = Boolean(useReducedMotion());
  const totalBeats = briefing.introBeats.length;
  const [flowState, dispatch] = useReducer(
    reduceBriefingFlowState,
    { mode, totalBeats },
    ({ mode: initialMode, totalBeats: initialTotalBeats }) =>
      createInitialBriefingState(initialMode, initialTotalBeats),
  );

  const safeIndex = Math.min(flowState.beatIndex, Math.max(totalBeats - 1, 0));
  const currentBeat =
    mode === 'entry' && flowState.phase === 'intro' && totalBeats > 0
      ? briefing.introBeats[safeIndex]
      : null;

  const [revealedCharCount, setRevealedCharCount] = useState<number>(() => {
    if (!isBrowser || !currentBeat || prefersReducedMotion) {
      return Array.from(currentBeat?.line ?? '').length;
    }
    return 0;
  });

  const inDialogue = Boolean(currentBeat);
  // Low for the whole conversation, so it does not swell between lines.
  useEffect(() => (inDialogue ? holdMusicLow() : undefined), [inDialogue]);
  const [voicedBeatId, setVoicedBeatId] = useState<string | null>(null);

  const turnSeqRef = useRef(0);
  /** Set when the player asks for the full line, so a late voice start does not retype it. */
  const lineShownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activePlaybackRef = useRef<ActiveAudioPlayback | null>(null);

  const stopTextAnimation = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const stopBeatPlayback = useCallback(() => {
    stopTextAnimation();
    if (activePlaybackRef.current) {
      activePlaybackRef.current.stop();
      activePlaybackRef.current = null;
    }
    audioPlayer.stop();
  }, [audioPlayer, stopTextAnimation]);

  useEffect(() => {
    audioPlayer.setMuted(isMuted);
  }, [audioPlayer, isMuted]);

  useEffect(() => {
    dispatch({ type: 'reset', mode, totalBeats });
  }, [briefing.caseId, mode, totalBeats]);

  useEffect(() => {
    if (!isBrowser || mode !== 'entry' || !hasIntroAudioManifest(briefing.caseId)) {
      return;
    }
    void audioPlayer.prefetchClips(
      briefing.caseId,
      briefing.introBeats.map((beat) => beat.beatId),
    );
  }, [audioPlayer, briefing.caseId, briefing.introBeats, isBrowser, mode]);

  useEffect(() => {
    if (!isBrowser) return;

    const seq = ++turnSeqRef.current;
    stopBeatPlayback();
    lineShownRef.current = false;

    if (!currentBeat) {
      return;
    }

    const totalChars = Array.from(currentBeat.line).length;
    if (totalChars === 0) {
      setRevealedCharCount(0);
      return;
    }

    const startFallbackTypewriter = () => {
      if (seq !== turnSeqRef.current) return;
      if (prefersReducedMotion || lineShownRef.current) {
        setRevealedCharCount(totalChars);
        return;
      }
      let count = 0;
      setRevealedCharCount(0);
      const stepMs = Math.max(
        10,
        Math.min(FALLBACK_CHAR_MS, Math.floor(FALLBACK_MAX_MS / totalChars)),
      );
      intervalRef.current = setInterval(() => {
        if (seq !== turnSeqRef.current) {
          if (intervalRef.current !== null) clearInterval(intervalRef.current);
          return;
        }
        count += 1;
        setRevealedCharCount(count);
        if (count >= totalChars && intervalRef.current !== null) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }, stepMs);
    };

    const startAudioSyncedReveal = (playback: ActiveAudioPlayback) => {
      if (seq !== turnSeqRef.current) {
        playback.stop();
        return;
      }
      activePlaybackRef.current = playback;

      if (prefersReducedMotion || lineShownRef.current) {
        setRevealedCharCount(totalChars);
        return;
      }

      const textTable = buildTextProgressTable(currentBeat.line);
      setRevealedCharCount(0);

      const tick = () => {
        if (seq !== turnSeqRef.current || !playback.isPlaying()) {
          return;
        }
        const envelope = playback.getEnvelope();
        const duration = playback.getDurationSec();
        const elapsed = playback.getElapsedSec();
        if (envelope) {
          const nextCount = computeRevealedCharCount(textTable, envelope, elapsed, duration);
          setRevealedCharCount((prev) => (nextCount > prev ? nextCount : prev));
        }
        if (typeof requestAnimationFrame === 'function') {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const finishAudioBeat = () => {
      if (seq !== turnSeqRef.current) return;
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      activePlaybackRef.current = null;
      setRevealedCharCount(totalChars);
    };

    if (!hasIntroAudioManifest(briefing.caseId)) {
      startFallbackTypewriter();
      return;
    }

    const startVoiceNow = () => {
      if (seq !== turnSeqRef.current) return;
      const playback = audioPlayer.playClip(
        briefing.caseId,
        currentBeat.beatId,
        currentBeat.line,
        { onEnded: finishAudioBeat },
      );
      if (playback) {
        setVoicedBeatId(currentBeat.beatId);
        startAudioSyncedReveal(playback);
      } else {
        startFallbackTypewriter();
      }
    };

    const playNow = () => {
      if (seq !== turnSeqRef.current) return;
      const preSfxUrl = audioPlayer
        .getCachedManifest(briefing.caseId)
        ?.get(currentBeat.beatId)?.preSfxUrl;
      if (preSfxUrl) {
        setRevealedCharCount(prefersReducedMotion || lineShownRef.current ? totalChars : 0);
        audioPlayer.playSfxUrl(preSfxUrl, startVoiceNow);
        return;
      }
      startVoiceNow();
    };

    if (audioPlayer.getCachedManifest(briefing.caseId)) {
      playNow();
    } else {
      setRevealedCharCount(prefersReducedMotion ? totalChars : 0);
      void audioPlayer.loadManifest(briefing.caseId).then(playNow);
    }

    return () => {
      stopBeatPlayback();
    };
  }, [audioPlayer, briefing.caseId, currentBeat, isBrowser, prefersReducedMotion, stopBeatPlayback]);

  useEffect(() => {
    return () => {
      turnSeqRef.current += 1;
      stopBeatPlayback();
    };
  }, [stopBeatPlayback]);

  useEffect(() => {
    if (mode !== 'recall' || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  // Shows the whole line at once. The voice keeps playing.
  const handleRevealBeat = useCallback(() => {
    if (!currentBeat) return;
    lineShownRef.current = true;
    stopTextAnimation();
    setRevealedCharCount(Array.from(currentBeat.line).length);
  }, [currentBeat, stopTextAnimation]);

  const handleReplayBeat = () => {
    if (!currentBeat) return;
    audioPlayer.unlock();
    handleRevealBeat();
    activePlaybackRef.current = audioPlayer.playClip(
      briefing.caseId,
      currentBeat.beatId,
      currentBeat.line,
      { onEnded: () => { activePlaybackRef.current = null; } },
    );
  };

  return (
    <LevelContextBriefingSurface
      briefing={briefing}
      mode={mode}
      flowState={flowState}
      prefersReducedMotion={prefersReducedMotion}
      revealedCharCount={currentBeat ? revealedCharCount : undefined}
      onRevealBeat={handleRevealBeat}
      onReplayBeat={
        !isMuted && currentBeat && voicedBeatId === currentBeat.beatId ? handleReplayBeat : undefined
      }
      isMuted={isMuted}
      onToggleMute={onToggleMute}
      onBack={() => {
        stopBeatPlayback();
        onBack?.();
      }}
      onStartInvestigation={onStartInvestigation}
      onClose={onClose}
      onAdvanceBeat={() => {
        audioPlayer.unlock();
        stopBeatPlayback();
        dispatch({ type: 'advance', totalBeats });
      }}
      onPrevBeat={() => {
        audioPlayer.unlock();
        stopBeatPlayback();
        dispatch({ type: 'prev' });
      }}
      onSkipIntro={() => {
        stopBeatPlayback();
        dispatch({ type: 'skip' });
      }}
    />
  );
};
