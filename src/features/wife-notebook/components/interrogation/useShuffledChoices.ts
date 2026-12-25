import { useMemo, useState } from 'react';
import type { ActiveConfrontationChoice, ScriptedConfrontationState } from '../../confrontationEngine';
import { shuffleChoices } from './shuffleChoices';

/** Beat cards are shuffled once per beat and per opened room; opening and ending keep their order. */
export function useShuffledChoices(session: ScriptedConfrontationState): readonly ActiveConfrontationChoice[] {
  const [roomSeed] = useState(() => Math.floor(Math.random() * 0x7fffffff));
  const { choices, phase, beatIndex } = session;
  return useMemo(
    () => (phase === 'beat' ? shuffleChoices(choices, roomSeed + beatIndex * 7919) : choices),
    [choices, phase, beatIndex, roomSeed],
  );
}
