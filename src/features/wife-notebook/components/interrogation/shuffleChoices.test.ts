import { describe, expect, it } from 'vitest';
import { shuffleChoices } from './shuffleChoices';

describe('shuffleChoices', () => {
  const choices = ['a', 'b', 'c', 'd'] as const;

  it('returns a permutation, stable per seed, without mutating the input', () => {
    const input = [...choices];
    for (let seed = 0; seed < 40; seed += 1) {
      const first = shuffleChoices(input, seed);
      expect([...first].sort()).toEqual([...choices]);
      expect(shuffleChoices(input, seed)).toEqual(first);
      expect(input).toEqual([...choices]);
    }
  });

  it('does not keep the same choice in first place across seeds', () => {
    const firsts = new Set(Array.from({ length: 40 }, (_, seed) => shuffleChoices(choices, seed)[0]));
    expect(firsts.size).toBe(choices.length);
  });
});
