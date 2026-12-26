import { describe, expect, it, vi } from 'vitest';
import type { SpeechAudioPlayer } from '../../shared/audio/speechAudioPlayer';
import type { CaseBriefingData } from '../../shared/contracts/game-flow';
import { LevelContextBriefing } from './LevelContextBriefing';

// No DOM in this test setup: run the component body once with inert hooks to reach its handlers.
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: (init: unknown) => [typeof init === 'function' ? (init as () => unknown)() : init, () => {}],
    useReducer: (_: unknown, arg: unknown, init: (value: unknown) => unknown) => [init(arg), () => {}],
    useRef: (current: unknown) => ({ current }),
    useCallback: (fn: unknown) => fn,
    useEffect: () => {},
  };
});
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => false,
}));

describe('intro line reveal', () => {
  it('shows the whole line and leaves the voice playing', () => {
    const audioPlayer = { stop: vi.fn(), playClip: vi.fn(), unlock: vi.fn() };
    const briefing = {
      caseId: 'case_01',
      introBeats: [{ beatId: 'intro_1', line: 'Anh về rồi đây.' }],
    } as CaseBriefingData;

    const surface = LevelContextBriefing({
      briefing,
      mode: 'entry',
      audioPlayer: audioPlayer as unknown as SpeechAudioPlayer,
    }) as { props: { onRevealBeat: () => void } };
    surface.props.onRevealBeat();

    expect(audioPlayer.stop).not.toHaveBeenCalled();
  });
});
