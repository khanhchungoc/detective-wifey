import { useEffect, useRef, useState } from 'react';
import { playSfx, preloadMusic, preloadSfx, requestMusic } from '../../../../shared/audio/gameAudio';
import type { ActiveConfrontationChoice } from '../../confrontationEngine';
import { CHOICE_TAP_GUARD_MS, type UseConfrontationDialogueTurnResult } from '../../useConfrontationDialogueTurn';
import { preloadWifePoint } from '../WifePointCutIn';

/** Time to read the confession before the wife cuts in. */
export const FINALE_PAUSE_MS = 900;
/** Length of the `verdict` sting. The drumroll waits for it, so the two never play together. */
const STING_MS = 3500;

/**
 * Runs between the confession and the closing card of any level with an ending: pause, wife cut-in,
 * then the card over a drumroll. Returns the turn with the card held back until its moment.
 */
export function useFinale(turn: UseConfrontationDialogueTurnResult, isBlocked: boolean) {
  const [stage, setStage] = useState<'wait' | 'cutin' | 'card'>('wait');
  const cardShownAt = useRef(0);
  const stingRef = useRef({ startedAt: 0, stop: () => {} });
  const isEnding = turn.displayPhase === 'ending';
  const isSettled = isEnding && turn.isDeckReady;
  const isCardOpen = isSettled && stage === 'card';

  useEffect(() => {
    if (!isEnding) return;
    preloadWifePoint();
    preloadSfx('verdict', 'accusation');
    preloadMusic('drumroll');
  }, [isEnding]);

  useEffect(() => {
    if (stage !== 'wait' || !isSettled || isBlocked) return undefined;
    const timer = window.setTimeout(() => {
      stingRef.current = { startedAt: Date.now(), stop: playSfx('verdict') };
      setStage('cutin');
    }, FINALE_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage, isSettled, isBlocked]);

  // Stops on the pick, and when the room closes.
  // Closing the room also ends the sting.
  useEffect(() => () => stingRef.current.stop(), []);

  useEffect(() => {
    if (!isCardOpen) return undefined;
    let release: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      release = requestMusic('drumroll');
    }, Math.max(0, stingRef.current.startedAt + STING_MS - Date.now()));
    return () => {
      window.clearTimeout(timer);
      release?.();
    };
  }, [isCardOpen]);

  const handleChoiceSelect = (choice: ActiveConfrontationChoice) => {
    if (isEnding) {
      // The tap that skips the cut-in must not also pick the card.
      if (!isCardOpen || Date.now() - cardShownAt.current < CHOICE_TAP_GUARD_MS) return;
      stingRef.current.stop();
      playSfx('accusation');
    }
    turn.handleChoiceSelect(choice);
  };

  return {
    turn: { ...turn, isDeckReady: turn.isDeckReady && (!isEnding || stage === 'card'), handleChoiceSelect },
    isCutIn: stage === 'cutin',
    finishCutIn: () => {
      cardShownAt.current = Date.now();
      setStage('card');
    },
  };
}
