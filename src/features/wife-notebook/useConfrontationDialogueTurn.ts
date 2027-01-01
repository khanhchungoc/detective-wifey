import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConfrontationMood } from '../../shared/contracts/case-schema';
import type {
  ActiveConfrontationChoice,
  ConfrontationStepPhase,
  ScriptedConfrontationState,
} from './confrontationEngine';
import gatherMore from '../../shared/content/gatherMore.json';
import {
  confrontationAudioPlayer,
  hasConfrontationAudioManifest,
  type ActiveAudioPlayback,
  type ConfrontationAudioPlayer,
} from './confrontationAudio';
import { useSpokenLine } from './useSpokenLine';

export type ConfrontationTurnStage = 'ready' | 'wife' | 'husband';

interface PreReplySnapshot {
  phase: ConfrontationStepPhase;
  topic: string | null;
  husbandMood: ConfrontationMood;
  hitSeq: number;
  currentStepIndex: number;
}

interface WifeTurnState {
  text: string;
  audioId: string | null;
  snapshot: PreReplySnapshot;
}

export interface UseConfrontationDialogueTurnParams {
  isOpen: boolean;
  session?: ScriptedConfrontationState | null;
  prefersReducedMotion: boolean;
  isMuted: boolean;
  onSelectChoice?: (choiceId: string) => void;
  audioPlayer?: ConfrontationAudioPlayer;
}

export interface UseConfrontationDialogueTurnResult {
  turnStage: ConfrontationTurnStage;
  isDeckReady: boolean;
  isTyping: boolean;
  isAudioActive: boolean;
  displayPhase: ConfrontationStepPhase;
  displayTopic: string | null;
  displayMood: ConfrontationMood;
  displayHitSeq: number;
  displayStepIndex: number;
  activeWifeLine: string;
  visibleWifeLine: string;
  activeHusbandLine: string;
  visibleHusbandLine: string;
  handleChoiceSelect: (choice: ActiveConfrontationChoice) => void;
  /** False just after the cards appear, so the second tap of a double-tap skip cannot answer. */
  isInputArmed: () => boolean;
  skipCurrentTurn: () => void;
  /** True while the couple says the gather-more lines, before the room closes. */
  isLeaving: boolean;
  handleGatherMore: (onLeave: () => void) => void;
}

const SKIP_TAP_GUARD_MS = 180;
export const CHOICE_TAP_GUARD_MS = 450;
const WIFE_TO_HUSBAND_BEAT_MS = 110;
/** Time to read the last reply before the room closes. */
const LEAVE_HOLD_MS = 900;
const GATHER_CLIP_IDS = {
  wife: `${gatherMore.choiceId}_wife`,
  husband: `${gatherMore.choiceId}_husband`,
};

export function useConfrontationDialogueTurn({
  isOpen,
  session,
  prefersReducedMotion,
  isMuted,
  onSelectChoice,
  audioPlayer = confrontationAudioPlayer,
}: UseConfrontationDialogueTurnParams): UseConfrontationDialogueTurnResult {
  const isBrowser = typeof window !== 'undefined';

  const [turnStage, setTurnStage] = useState<ConfrontationTurnStage>(() =>
    isBrowser && isOpen && session?.husbandLine ? 'husband' : 'ready',
  );
  const [wifeTurn, setWifeTurn] = useState<WifeTurnState | null>(null);
  const [revealedCount, setRevealedCount] = useState<number>(() => {
    if (!isBrowser || !session?.husbandLine || prefersReducedMotion) {
      return Array.from(session?.husbandLine ?? '').length;
    }
    return 0;
  });
  const [isAudioActive, setIsAudioActive] = useState(false);

  const turnSeqRef = useRef(0);
  const turnStartedAtRef = useRef(0);
  const readyAtRef = useRef(0);
  const activePlaybackRef = useRef<ActiveAudioPlayback | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastProcessedHusbandKeyRef = useRef<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const onLeaveRef = useRef<(() => void) | null>(null);
  const isHoldingRef = useRef(false);

  const clearTimersAndAnimations = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (activePlaybackRef.current) {
      activePlaybackRef.current.stop();
      activePlaybackRef.current = null;
    }
    audioPlayer.stop();
  }, [audioPlayer]);

  // Keep player mute state synced immediately without interrupting timeline.
  useEffect(() => {
    audioPlayer.setMuted(isMuted);
  }, [audioPlayer, isMuted]);

  // Load level manifest and prefetch clips for currently visible choices.
  const caseId = session?.caseId ?? '';
  const choices = session?.choices;
  useEffect(() => {
    if (!isBrowser || !isOpen || !caseId || !hasConfrontationAudioManifest(caseId)) {
      return;
    }
    const ids = (choices ?? []).flatMap(c => [c.wifeAudioId, c.expectedHusbandAudioId]);
    void audioPlayer.prefetchClips(caseId, ids);
  }, [audioPlayer, caseId, choices, isBrowser, isOpen]);

  useEffect(() => {
    if (!isBrowser || !isOpen || session?.phase !== 'beat') return;
    void audioPlayer.prefetchClips(gatherMore.audioKey, Object.values(GATHER_CLIP_IDS));
  }, [audioPlayer, isBrowser, isOpen, session?.phase]);

  // Reset cleanly on close, unmount, or session reset to opening.
  useEffect(() => {
    if (!isOpen || !session) {
      turnSeqRef.current += 1;
      clearTimersAndAnimations();
      lastProcessedHusbandKeyRef.current = null;
      setTurnStage('ready');
      setWifeTurn(null);
      setIsAudioActive(false);
      setRevealedCount(0);
      return;
    }
    if (session.phase === 'opening' && session.husbandLine === null) {
      turnSeqRef.current += 1;
      clearTimersAndAnimations();
      lastProcessedHusbandKeyRef.current = null;
      setTurnStage('ready');
      setWifeTurn(null);
      setIsAudioActive(false);
      setRevealedCount(0);
    }
  }, [clearTimersAndAnimations, isOpen, session]);

  useEffect(() => {
    return () => {
      turnSeqRef.current += 1;
      clearTimersAndAnimations();
    };
  }, [clearTimersAndAnimations]);

  const startTypewriterOrAudioForText = useSpokenLine({
    audioPlayer,
    isBrowser,
    prefersReducedMotion,
    turnSeqRef,
    activePlaybackRef,
    rafRef,
    intervalRef,
    setRevealedCount,
    setIsAudioActive,
  });

  const husbandKey = session
    ? `${session.caseId}-${session.phase}-${session.beatIndex}-${session.selectedEndingChoiceId ?? 'none'}-${session.husbandLine ?? ''}`
    : null;

  // Drive Husband turn whenever turnStage enters 'husband' or a new husbandLine arrives externally.
  useEffect(() => {
    if (!isBrowser || !isOpen || !session || !session.husbandLine) {
      return;
    }
    if (turnStage === 'wife') {
      return;
    }
    if (husbandKey === lastProcessedHusbandKeyRef.current) {
      return;
    }
    lastProcessedHusbandKeyRef.current = husbandKey;

    const seq = ++turnSeqRef.current;
    turnStartedAtRef.current = Date.now();
    clearTimersAndAnimations();
    setTurnStage('husband');

    startTypewriterOrAudioForText(
      session.husbandLine,
      session.caseId,
      session.lastHusbandAudioId,
      seq,
      true,
      () => {
        if (seq !== turnSeqRef.current) return;
        setTurnStage('ready');
      },
    );
  }, [
    clearTimersAndAnimations,
    husbandKey,
    isBrowser,
    isOpen,
    session,
    startTypewriterOrAudioForText,
    turnStage,
  ]);

  useEffect(() => {
    if (turnStage === 'ready') readyAtRef.current = Date.now();
  }, [turnStage, session?.phase, session?.beatIndex]);

  const isInputArmed = useCallback(() => Date.now() - readyAtRef.current >= CHOICE_TAP_GUARD_MS, []);

  const handleChoiceSelect = useCallback((choice: ActiveConfrontationChoice) => {
    if (!session || !onSelectChoice || turnStage !== 'ready' || !isInputArmed()) return;

    // Unlock Web Audio synchronously inside user gesture for iOS Safari compatibility.
    audioPlayer.unlock();

    const seq = ++turnSeqRef.current;
    turnStartedAtRef.current = Date.now();
    clearTimersAndAnimations();

    const snapshot: PreReplySnapshot = {
      phase: session.phase,
      topic: session.topic,
      husbandMood: session.husbandMood,
      hitSeq: session.hitSeq,
      currentStepIndex: session.currentStepIndex,
    };

    const targetCaseId = session.caseId;
    const wifeAudioId = choice.wifeAudioId ?? null;
    const hasManifest = hasConfrontationAudioManifest(targetCaseId);
    const cachedManifest = hasManifest ? audioPlayer.getCachedManifest(targetCaseId) : null;
    const definitelyHasNoWifeAudio =
      !hasManifest ||
      !wifeAudioId ||
      (cachedManifest !== null && !cachedManifest.has(wifeAudioId));

    // Advance engine state immediately so strikes/victory persist cleanly.
    onSelectChoice(choice.choiceId);

    if (definitelyHasNoWifeAudio) {
      // No wife audio for this level/clip: let the husband effect run as soon as session updates.
      setWifeTurn(null);
      setRevealedCount(0);
      setTurnStage('husband');
      return;
    }

    setWifeTurn({
      text: choice.wifeLine,
      audioId: wifeAudioId,
      snapshot,
    });
    setRevealedCount(prefersReducedMotion ? Array.from(choice.wifeLine).length : 0);
    setTurnStage('wife');

    startTypewriterOrAudioForText(
      choice.wifeLine,
      targetCaseId,
      wifeAudioId,
      seq,
      false,
      () => {
        if (seq !== turnSeqRef.current) return;
        timerRef.current = setTimeout(() => {
          if (seq !== turnSeqRef.current) return;
          setWifeTurn(null);
          setRevealedCount(0);
          setTurnStage('husband');
        }, WIFE_TO_HUSBAND_BEAT_MS);
      },
    );
  }, [
    audioPlayer,
    clearTimersAndAnimations,
    isInputArmed,
    onSelectChoice,
    prefersReducedMotion,
    session,
    startTypewriterOrAudioForText,
    turnStage,
  ]);

  const holdThenLeave = useCallback((seq: number) => {
    isHoldingRef.current = true;
    timerRef.current = setTimeout(() => {
      if (seq === turnSeqRef.current) onLeaveRef.current?.();
    }, LEAVE_HOLD_MS);
  }, []);

  const sayGatherReply = useCallback((seq: number) => {
    setRevealedCount(0);
    setTurnStage('husband');
    startTypewriterOrAudioForText(
      gatherMore.husbandLine,
      gatherMore.audioKey,
      GATHER_CLIP_IDS.husband,
      seq,
      true,
      () => {
        if (seq === turnSeqRef.current) holdThenLeave(seq);
      },
    );
  }, [holdThenLeave, startTypewriterOrAudioForText]);

  const handleGatherMore = useCallback((onLeave: () => void) => {
    if (!session || turnStage !== 'ready' || !isInputArmed()) return;

    audioPlayer.unlock();
    const seq = ++turnSeqRef.current;
    turnStartedAtRef.current = Date.now();
    clearTimersAndAnimations();
    // The last answer is already on screen, so its reply must not play again.
    lastProcessedHusbandKeyRef.current = husbandKey;
    onLeaveRef.current = onLeave;
    isHoldingRef.current = false;
    setIsLeaving(true);
    setWifeTurn(null);
    setRevealedCount(0);
    setTurnStage('wife');
    startTypewriterOrAudioForText(
      gatherMore.wifeLine,
      gatherMore.audioKey,
      GATHER_CLIP_IDS.wife,
      seq,
      true,
      () => {
        if (seq !== turnSeqRef.current) return;
        timerRef.current = setTimeout(() => {
          if (seq === turnSeqRef.current) sayGatherReply(seq);
        }, WIFE_TO_HUSBAND_BEAT_MS);
      },
    );
  }, [
    audioPlayer,
    clearTimersAndAnimations,
    husbandKey,
    isInputArmed,
    sayGatherReply,
    session,
    startTypewriterOrAudioForText,
    turnStage,
  ]);

  const skipCurrentTurn = useCallback(() => {
    if (turnStage === 'ready' || !session) return;
    if (Date.now() - turnStartedAtRef.current < SKIP_TAP_GUARD_MS) return;

    audioPlayer.unlock();
    const seq = ++turnSeqRef.current;
    clearTimersAndAnimations();
    setIsAudioActive(false);

    if (isLeaving) {
      if (turnStage === 'wife') {
        sayGatherReply(seq);
      } else if (isHoldingRef.current) {
        onLeaveRef.current?.();
      } else {
        setRevealedCount(Array.from(gatherMore.husbandLine).length);
        holdThenLeave(seq);
      }
      return;
    }

    if (turnStage === 'wife') {
      setWifeTurn(null);
      setRevealedCount(prefersReducedMotion ? Array.from(session.husbandLine ?? '').length : 0);
      setTurnStage('husband');
      return;
    }

    if (turnStage === 'husband') {
      lastProcessedHusbandKeyRef.current = husbandKey;
      setRevealedCount(Array.from(session.husbandLine ?? '').length);
      setTurnStage('ready');
    }
  }, [
    audioPlayer,
    clearTimersAndAnimations,
    holdThenLeave,
    husbandKey,
    isLeaving,
    prefersReducedMotion,
    sayGatherReply,
    session,
    turnStage,
  ]);

  const activeWifeLine = isLeaving
    ? gatherMore.wifeLine
    : turnStage === 'wife' && wifeTurn ? wifeTurn.text : (session?.lastWifeLine ?? '');
  const activeHusbandLine =
    turnStage === 'wife' ? '' : isLeaving ? gatherMore.husbandLine : (session?.husbandLine ?? '');

  const wifeChars = Array.from(activeWifeLine);
  const husbandChars = Array.from(activeHusbandLine);

  const visibleWifeLine =
    turnStage === 'wife'
      ? wifeChars.slice(0, Math.min(revealedCount, wifeChars.length)).join('')
      : activeWifeLine;

  const visibleHusbandLine =
    turnStage === 'husband'
      ? husbandChars.slice(0, Math.min(revealedCount, husbandChars.length)).join('')
      : activeHusbandLine;

  const isTyping =
    isBrowser &&
    !prefersReducedMotion &&
    ((turnStage === 'wife' && revealedCount < wifeChars.length) ||
      (turnStage === 'husband' && revealedCount < husbandChars.length));

  const snapshot = turnStage === 'wife' ? wifeTurn?.snapshot : null;

  return {
    turnStage,
    isDeckReady: turnStage === 'ready',
    isTyping,
    isAudioActive,
    displayPhase: snapshot ? snapshot.phase : (session?.phase ?? 'opening'),
    displayTopic: snapshot ? snapshot.topic : (session?.topic ?? null),
    displayMood: isLeaving && turnStage === 'husband'
      ? (gatherMore.husbandMood as ConfrontationMood)
      : snapshot ? snapshot.husbandMood : (session?.husbandMood ?? 'confident'),
    displayHitSeq: snapshot ? snapshot.hitSeq : (session?.hitSeq ?? 0),
    displayStepIndex: snapshot ? snapshot.currentStepIndex : (session?.currentStepIndex ?? 0),
    activeWifeLine,
    visibleWifeLine,
    activeHusbandLine,
    visibleHusbandLine,
    handleChoiceSelect,
    isInputArmed,
    skipCurrentTurn,
    isLeaving,
    handleGatherMore,
  };
}
