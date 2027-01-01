import { describe, expect, it } from 'vitest';
import { loadCase } from '../case-runtime';
import {
  COOLDOWN_MS, MAX_USES, NEW_SIXTH_SENSE, hintHistory, hintedAppId, moreHint, nextHint, pressSixthSense,
  spendSixthSense, type PinnedTag,
} from './sixthSense';

const case00 = loadCase('case_00');
const order = case00.sixthSense!.map(clue => clue.nodeId);
const node = (nodeId: string) => case00.knowledgeGraph!.nodes.find(item => item.nodeId === nodeId)!;
const pin = (...nodeIds: string[]): PinnedTag[] => nodeIds.map(id => ({
  sourceApp: node(id).sourceAppId!, evidence: { recordId: node(id).recordRefId },
}));
const target = (tags: PinnedTag[]) => {
  const hint = nextHint(case00, tags);
  return hint.kind === 'clue' ? hint.nodeId : hint.kind;
};

describe('Giác quan thứ 6 rules', () => {
  it('points at the clues in the listed order and skips pinned ones', () => {
    expect(order).toEqual(['node_record_zola_tung', 'node_record_phone_contact',
      'node_record_zola_alibi', 'node_record_photo_laptop']);
    expect(target([])).toBe(order[0]);
    expect(target(pin(order[0]))).toBe(order[1]);
    expect(target(pin(order[1]))).toBe(order[0]);
    expect(target(pin(order[0], order[1]))).toBe(order[2]);
    expect(target(pin(order[0], order[1], order[2]))).toBe(order[3]);
  });

  it('says done when every clue is pinned, at no cost', () => {
    const tags = pin(...order);
    expect(target(tags)).toBe('done');
    expect(pressSixthSense(case00, tags, NEW_SIXTH_SENSE, 0, false)).toEqual({ kind: 'show', hint: { kind: 'done' } });
  });

  it('opens the list once a hint exists, even during cooldown or with no use left', () => {
    const first = pressSixthSense(case00, [], NEW_SIXTH_SENSE, 0, false);
    expect(first).toMatchObject({ kind: 'show', spend: order[0] });
    const state = { ...spendSixthSense(NEW_SIXTH_SENSE, order[0], 0, false), used: MAX_USES };
    expect(pressSixthSense(case00, [], state, 1, false)).toEqual({ kind: 'list' });
    expect(pressSixthSense(case00, pin(...order), state, 1, false)).toEqual({ kind: 'list' });
    expect(hintedAppId(case00, [], state)).toBe('messages');
    expect(hintedAppId(case00, pin(order[0]), state)).toBeUndefined();
  });

  it('asks for the next clue not hinted yet, also while the last one is not pinned', () => {
    const state = spendSixthSense(NEW_SIXTH_SENSE, order[0], 1000, false);
    expect(state).toMatchObject({ used: 1, cooldownUntil: 1000 + COOLDOWN_MS, history: [order[0]] });
    expect(moreHint(case00, [], state, COOLDOWN_MS)).toMatchObject({ hint: { nodeId: order[1] }, ready: false });
    expect(moreHint(case00, [], state, 1000 + COOLDOWN_MS)).toMatchObject({ hint: { nodeId: order[1] }, ready: true });
    const next = spendSixthSense(state, order[1], 1000 + COOLDOWN_MS, false);
    expect(next.history).toEqual([order[0], order[1]]);
    expect(hintHistory(case00, pin(order[0]), next)).toMatchObject([
      { nodeId: order[0], pinned: true }, { nodeId: order[1], pinned: false },
    ]);
  });

  it('says why there is nothing new to ask for', () => {
    const state = { ...NEW_SIXTH_SENSE, history: [...order] };
    expect(moreHint(case00, [], state, 0)).toEqual({ hint: { kind: 'hinted' }, ready: false });
    expect(moreHint(case00, pin(...order), state, 0)).toEqual({ hint: { kind: 'done' }, ready: false });
    expect(moreHint({ ...case00, sixthSense: undefined }, [], state, 0)).toEqual({ hint: { kind: 'missing' }, ready: false });
  });

  it('keeps the hint of an old save that has only targetNodeId', () => {
    const old = { used: 1, cooldownUntil: 0, targetNodeId: order[0] };
    expect(pressSixthSense(case00, [], old, 0, false)).toEqual({ kind: 'list' });
    expect(hintHistory(case00, [], old)).toMatchObject([{ nodeId: order[0], pinned: false }]);
    expect(spendSixthSense(old, order[1], 0, false).history).toEqual([order[0], order[1]]);
  });

  it('gives three paid hints, plus the free tutorial one', () => {
    expect(spendSixthSense(NEW_SIXTH_SENSE, order[0], 0, true).used).toBe(0);
    let state = NEW_SIXTH_SENSE;
    for (let i = 0; i < MAX_USES; i++) state = spendSixthSense(state, order[i], 0, false);
    expect(state.used).toBe(3);
    expect(moreHint(case00, [], state, COOLDOWN_MS)).toMatchObject({ hint: { nodeId: order[3] }, ready: false });
  });

  it('stops after the case is solved', () => {
    const state = { ...NEW_SIXTH_SENSE, solved: true };
    expect(pressSixthSense(case00, [], state, 0, false)).toEqual({ kind: 'none' });
    expect(moreHint(case00, [], state, 0).ready).toBe(false);
    expect(hintedAppId(case00, [], { ...state, targetNodeId: order[0] })).toBeUndefined();
  });
});
