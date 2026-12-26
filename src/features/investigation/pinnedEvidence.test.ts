import { describe, expect, it } from 'vitest';
import { pinnedRecordIds, unpinRecord } from './pinnedEvidence';
import { tagSuspect, type TaggedSuspect } from './tagSuspect';

const pin = (list: TaggedSuspect[], recordId: string, kind: 'message' | 'conversation' | 'transaction', snippet = recordId) =>
  tagSuspect(list, 'Khoa BE', kind === 'transaction' ? 'banking' : 'internet-messaging', list.length + 1, {
    caseId: 'case_01', recordId, title: 'Khoa BE', snippet, kind,
    ...(kind === 'transaction' ? {} : { conversationId: 'thread_1' }),
  }).suspects;

describe('pinned evidence at the source', () => {
  it('marks messages, conversations and single records as pinned', () => {
    const list = pin(pin(pin([], 'msg_1', 'message'), 'thread_1', 'conversation'), 'tx_1', 'transaction');
    expect([...pinnedRecordIds(list)].sort()).toEqual(['msg_1', 'thread_1', 'tx_1']);
  });

  it('removes one message and keeps the rest of the card', () => {
    const list = unpinRecord(pin(pin([], 'msg_1', 'message'), 'msg_2', 'message'), 'msg_1');
    expect([...pinnedRecordIds(list)]).toEqual(['msg_2']);
  });

  it('removes a conversation pin without losing its pinned messages', () => {
    const list = unpinRecord(pin(pin([], 'msg_1', 'message'), 'thread_1', 'conversation'), 'thread_1');
    expect([...pinnedRecordIds(list)]).toEqual(['msg_1']);
  });

  it('removes the whole card with its last record', () => {
    expect(unpinRecord(pin([], 'msg_1', 'message'), 'msg_1')).toEqual([]);
    expect(unpinRecord(pin([], 'tx_1', 'transaction'), 'tx_1')).toEqual([]);
  });
});
