import { describe, expect, it } from 'vitest';
import { HUSBANDS } from '.';
import { checkLevelChain } from './shared/checkLevelChain';

describe('registered level chains', () => {
  it.each(HUSBANDS.map((husband) => [husband.master.husband.husbandId, husband] as const))('%s follows the chain rules', (_id, { levels }) => {
    expect(checkLevelChain(levels.map((level) => level.parts))).toEqual([]);
  });
});
