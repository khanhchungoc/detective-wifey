import { useEffect, useRef } from 'react';
import type { ActiveConfrontationChoice } from '../../confrontationEngine';
import type { UseConfrontationDialogueTurnResult } from '../../useConfrontationDialogueTurn';

interface RoomKeyboardParams {
  turn: UseConfrontationDialogueTurnResult;
  /** In displayed order: number keys follow what the player sees. */
  choices: readonly ActiveConfrontationChoice[];
  beatIndex: number;
  isEnabled: boolean;
  onSelect: (choice: ActiveConfrontationChoice) => void;
  /** The button after the choices, in a beat only. */
  onGatherMore: () => void;
  onBack: () => void;
}

function moveFocus(root: HTMLElement | null, step: 1 | -1): boolean {
  const buttons = Array.from(root?.querySelectorAll<HTMLButtonElement>('.confrontation-choice:not([disabled])') ?? []);
  if (!buttons.length) return false;
  const active = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = active < 0 && step < 0 ? buttons.length - 1 : (active + step + buttons.length) % buttons.length;
  buttons[next].focus({ preventScroll: true });
  return true;
}

export function useRoomKeyboard({ turn, choices, beatIndex, isEnabled, onSelect, onGatherMore, onBack }: RoomKeyboardParams) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus the room, not card 1, so every card stays at rest until keyboard navigation.
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, [turn.displayPhase, beatIndex]);

  useEffect(() => {
    if (!isEnabled) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onBack();
        return;
      }
      const isNumber = event.key >= '1' && event.key <= '9';
      if (!turn.isDeckReady) {
        if (event.key === ' ' || event.key === 'Enter' || (!turn.isAudioActive && isNumber)) {
          event.preventDefault();
          turn.skipCurrentTurn();
        }
        return;
      }
      if (turn.displayPhase === 'failed' || turn.displayPhase === 'resolved') return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (moveFocus(dialogRef.current, event.key === 'ArrowDown' ? 1 : -1)) event.preventDefault();
        return;
      }
      const choice = isNumber ? choices[Number(event.key) - 1] : undefined;
      if (choice) {
        event.preventDefault();
        onSelect(choice);
      } else if (turn.displayPhase === 'beat' && Number(event.key) === choices.length + 1) {
        event.preventDefault();
        onGatherMore();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return { dialogRef };
}
