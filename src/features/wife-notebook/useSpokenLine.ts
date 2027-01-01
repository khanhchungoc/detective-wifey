import { useCallback, type MutableRefObject } from 'react';
import { getTypewriterStepMs } from './confrontationMotion';
import {
  buildTextProgressTable,
  computeRevealedCharCount,
  hasConfrontationAudioManifest,
  type ActiveAudioPlayback,
  type ConfrontationAudioPlayer,
} from './confrontationAudio';

interface UseSpokenLineParams {
  audioPlayer: ConfrontationAudioPlayer;
  isBrowser: boolean;
  prefersReducedMotion: boolean;
  /** A new number cancels the line that is being said. */
  turnSeqRef: MutableRefObject<number>;
  activePlaybackRef: MutableRefObject<ActiveAudioPlayback | null>;
  rafRef: MutableRefObject<number | null>;
  intervalRef: MutableRefObject<ReturnType<typeof setInterval> | null>;
  setRevealedCount: (next: number | ((previous: number) => number)) => void;
  setIsAudioActive: (active: boolean) => void;
}

/** Says one line: the recorded clip with text in sync, or the typewriter when there is no clip. */
export function useSpokenLine({
  audioPlayer,
  isBrowser,
  prefersReducedMotion,
  turnSeqRef,
  activePlaybackRef,
  rafRef,
  intervalRef,
  setRevealedCount,
  setIsAudioActive,
}: UseSpokenLineParams) {
  return useCallback((
    text: string,
    targetCaseId: string,
    clipId: string | null,
    seq: number,
    fallbackTypewriterWhenNoAudio: boolean,
    onDone: () => void,
  ) => {
    const chars = Array.from(text);
    const totalChars = chars.length;

    if (!isBrowser || totalChars === 0) {
      setRevealedCount(totalChars);
      setIsAudioActive(false);
      onDone();
      return;
    }

    const startFallbackTypewriter = () => {
      if (seq !== turnSeqRef.current) return;
      if (!fallbackTypewriterWhenNoAudio) {
        setRevealedCount(totalChars);
        setIsAudioActive(false);
        onDone();
        return;
      }
      setIsAudioActive(false);
      if (prefersReducedMotion) {
        setRevealedCount(totalChars);
        onDone();
        return;
      }
      let current = 0;
      setRevealedCount(0);
      const stepMs = getTypewriterStepMs(totalChars);
      intervalRef.current = setInterval(() => {
        if (seq !== turnSeqRef.current) {
          if (intervalRef.current !== null) clearInterval(intervalRef.current);
          return;
        }
        current += 1;
        setRevealedCount(current);
        if (current >= totalChars) {
          if (intervalRef.current !== null) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          onDone();
        }
      }, stepMs);
    };

    const startAudioSyncedReveal = (playback: ActiveAudioPlayback) => {
      if (seq !== turnSeqRef.current) {
        playback.stop();
        return;
      }
      activePlaybackRef.current = playback;
      setIsAudioActive(true);

      if (prefersReducedMotion) {
        setRevealedCount(totalChars);
        return;
      }

      const textTable = buildTextProgressTable(text);
      setRevealedCount(0);

      const tick = () => {
        if (seq !== turnSeqRef.current || !playback.isPlaying()) {
          return;
        }
        const envelope = playback.getEnvelope();
        const duration = playback.getDurationSec();
        const elapsed = playback.getElapsedSec();
        if (envelope) {
          const nextCount = computeRevealedCharCount(textTable, envelope, elapsed, duration);
          setRevealedCount(prev => (nextCount > prev ? nextCount : prev));
        }
        if (typeof requestAnimationFrame === 'function') {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const finishAudioTurn = () => {
      if (seq !== turnSeqRef.current) return;
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      activePlaybackRef.current = null;
      setRevealedCount(totalChars);
      setIsAudioActive(false);
      onDone();
    };

    if (!clipId || !hasConfrontationAudioManifest(targetCaseId)) {
      startFallbackTypewriter();
      return;
    }

    const cachedManifest = audioPlayer.getCachedManifest(targetCaseId);
    if (cachedManifest) {
      const playback = audioPlayer.playClip(targetCaseId, clipId, text, {
        onEnded: finishAudioTurn,
      });
      if (playback) {
        startAudioSyncedReveal(playback);
      } else {
        startFallbackTypewriter();
      }
      return;
    }

    // Manifest is still loading (e.g. player tapped immediately on opening).
    setIsAudioActive(true);
    setRevealedCount(prefersReducedMotion ? totalChars : 0);
    void audioPlayer.loadManifest(targetCaseId).then(() => {
      if (seq !== turnSeqRef.current) return;
      const playback = audioPlayer.playClip(targetCaseId, clipId, text, {
        onEnded: finishAudioTurn,
      });
      if (playback) {
        startAudioSyncedReveal(playback);
      } else {
        startFallbackTypewriter();
      }
    });
  }, [
    activePlaybackRef,
    audioPlayer,
    intervalRef,
    isBrowser,
    prefersReducedMotion,
    rafRef,
    setIsAudioActive,
    setRevealedCount,
    turnSeqRef,
  ]);
}
