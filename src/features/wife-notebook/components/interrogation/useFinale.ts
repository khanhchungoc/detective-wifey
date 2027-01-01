import { useEffect, useRef, useState } from 'react';
import { playSfx, preloadMusic, preloadSfx, requestMusic } from '../../../../shared/audio/gameAudio';
import type { ActiveConfrontationChoice } from '../../confrontationEngine';
import { CHOICE_TAP_GUARD_MS, type UseConfrontationDialogueTurnResult } from '../../useConfrontationDialogueTurn';
import { preloadWifePoint } from '../WifePointCutIn';

/** Time to read the confession before the wife cuts in. */
export const FINALE_PAUSE_MS = 900;

/**
 * Runs between the confession and the closing card of any level with an ending: pause, wife cut-in,
 * then the card over a drumroll. Returns the turn with the card held back until its moment.
 */
export function useFinale(turn: UseConfrontationDialogueTurnResult, isBlocked: boolean) {
  const [stage, setStage] = useState<'wait' | 'cutin' | 'card'>('wait');
  const cardShownAt = useRef(0);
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
      playSfx('verdict');
      setStage('cutin');
    }, FINALE_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [stage, isSettled, isBlocked]);

  // Stops on the pick, and when the room closes.
  useEffect(() => (isCardOpen ? requestMusic('drumroll') : undefined), [isCardOpen]);

  const handleChoiceSelect = (choice: ActiveConfrontationChoice) => {
    if (isEnding) {
      // The tap that skips the cut-in must not also pick the card.
      if (!isCardOpen || Date.now() - cardShownAt.current < CHOICE_TAP_GUARD_MS) return;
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
