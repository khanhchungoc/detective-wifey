import { describe, expect, it } from 'vitest';
import { composeLevel, type LevelParts } from './composeLevel';
import { resolveLevel } from './resolveLevel';
import { buildLevelCatalog } from './catalog';
import { checkLevelChain } from './checkLevelChain';
import { fakeHusband, fakeLevels } from '../../../tests/helpers/fakeHusbandFixture';

type Thread = { threadId: string; unreadCount: number; messages: Array<Record<string, string>> };
const threads = (parts: LevelParts) => (parts.apps.messages as { threads: Thread[] }).threads;
const app = (parts: LevelParts, id: string) => parts.apps[id] as Record<string, unknown>;

describe('composeLevel', () => {
  it('returns the parts untouched without a previous level', () => {
    const [first] = fakeLevels();
    expect(composeLevel(first)).toBe(first);
  });

  it('keeps own records first, joins a shared thread by message ID and marks carried content read', () => {
    const [, second] = fakeLevels();
    const full = composeLevel(second);
    expect(threads(full).map((thread) => thread.threadId)).toEqual(['sms_a', 'sms_b']);
    const [shared, carried] = threads(full);
    expect(shared.messages.map((message) => message.messageId)).toEqual(['m1', 'm3']);
    expect(shared.unreadCount).toBe(2);
    expect(carried.unreadCount).toBe(0);
    expect(full.contacts.map((contact) => contact.contactId)).toEqual(['c_a', 'c_b']);
  });

  it('orders album photos newest first', () => {
    const [, second] = fakeLevels();
    const albums = (composeLevel(second).apps.photos as { albums: Array<{ photos: Array<{ id: string }> }> }).albums;
    expect(albums[0].photos.map((photo) => photo.id)).toEqual(['p2', 'p1']);
  });

  it('applies remove and update to carried records only, without touching the previous level', () => {
    const [first, second] = fakeLevels();
    second.changes = [
      { action: 'remove', path: 'messages/threads/sms_b', reason: 'deleted' },
      { action: 'update', path: 'contacts/c_b', set: { savedName: 'Spam' }, reason: 'renamed' },
    ];
    const before = structuredClone(first);
    const full = composeLevel(second);
    expect(threads(full).map((thread) => thread.threadId)).toEqual(['sms_a']);
    expect(full.contacts.find((contact) => contact.contactId === 'c_b')?.savedName).toBe('Spam');
    expect(first).toEqual(before);
  });

  it('moves a carried suspect tag to the slot of the same person, or drops it', () => {
    const [first, second] = fakeLevels();
    const pool = (...people: string[]) => people.map((personId, i) => ({ suspectId: `suspect_0${i + 1}`, personId }));
    first.meta.suspectPool = pool('person_a', 'person_b');
    second.meta.suspectPool = pool('person_b');
    first.apps = { mail: { items: ['suspect_01', 'suspect_02', 'husband_fake'].map((suspectId, i) => ({ id: `r${i}`, suspectId, suspectName: 'X' })) } };
    second.apps = {};
    expect((composeLevel(second).apps.mail as { items: unknown[] }).items).toEqual([
      { id: 'r0' },
      { id: 'r1', suspectId: 'suspect_01', suspectName: 'X' },
      { id: 'r2', suspectId: 'husband_fake', suspectName: 'X' },
    ]);
  });

  it('stamps the earlier year on carried yearless dates only when the year changes', () => {
    const carriedDate = (narrativeDate: string) => {
      const [first, second] = fakeLevels();
      first.meta.narrativeDate = '2026-10-15';
      second.meta.narrativeDate = narrativeDate;
      first.apps = { mail: { items: [{ id: 'old', date: '14/10 09:00' }] } };
      return (composeLevel(second).apps.mail as { items: Array<{ date: string }> }).items[0].date;
    };
    expect(carriedDate('2027-03-08')).toBe('14/10/2026 09:00');
    expect(carriedDate('2026-11-01')).toBe('14/10 09:00');
  });

  it('fails on a missing target and on a change without a reason', () => {
    const [, second] = fakeLevels();
    second.changes = [{ action: 'remove', path: 'messages/threads/nope', reason: 'x' }];
    expect(() => composeLevel(second)).toThrow(/case_f2.*nope.*no such carried record/);
    second.changes = [{ action: 'remove', path: 'messages/threads/sms_b', reason: ' ' }];
    expect(() => composeLevel(second)).toThrow(/needs a reason/);
  });
});

describe('a second husband', () => {
  const levels = fakeLevels().map((parts) => ({ parts, config: resolveLevel(fakeHusband, parts) }));

  it('passes the chain check and builds a catalog from its own data', () => {
    expect(checkLevelChain(levels.map((level) => level.parts))).toEqual([]);
    expect(buildLevelCatalog([{ master: fakeHusband, levels }]).map((level) => [level.husbandId, level.caseId, level.activeAppCount]))
      .toEqual([['husband_fake', 'case_f1', 2], ['husband_fake', 'case_f2', 2]]);
  });

  it('keeps author notes out of the game payload', () => {
    const [, second] = fakeLevels();
    threads(second)[0].messages[0].backdatedReason = 'hidden before';
    expect(JSON.stringify(resolveLevel(fakeHusband, second))).not.toContain('backdatedReason');
  });
});

describe('checkLevelChain', () => {
  it('rejects a photo ID that overwrites a carried photo', () => {
    const [first, second] = fakeLevels();
    second.apps.photos = { albums: [{ id: 'album', photos: [{ id: 'p1', date: '20/02' }] }] };
    expect(checkLevelChain([first, second]).join('\n')).toContain('overwrites a carried photo');
  });

  const errorsFor = (break_: (second: LevelParts, first: LevelParts) => void) => {
    const [first, second] = fakeLevels();
    break_(second, first);
    return checkLevelChain([first, second]).join('\n');
  };
  const message = (id: string, timestamp: string) => ({ messageId: id, timestamp });

  it.each<[string, (second: LevelParts, first: LevelParts) => void, RegExp]>([
    ['a carried record lost without a reason', (s) => { app(s, 'messages').threads = null; }, /case_f2: carried record messages\/threads\/sms_b is gone/],
    ['a duplicate ID', (s) => { threads(s).push(threads(s)[0]); }, /case_f2: duplicate ID messages\/threads\/sms_a/],
    ['one contact ID with two people', (s) => { s.contacts[0] = { ...s.contacts[0], personId: 'person_b' }; }, /case_f2: c_a is person_b, but person_a in case_f1/],
    ['a new record older than the previous level', (s) => { threads(s)[0].messages.push(message('m_old', '01/01/2027 08:00')); }, /m_old is new but dated before/],
    ['a record after the narrative time', (s) => { threads(s)[0].messages.push(message('m_late', '01/03/2027 08:00')); }, /m_late is dated after/],
    ['an open app grayed again', (s) => { s.meta.grayedOutAppIds = ['photos']; }, /app "photos" was open before/],
    ['a graph node on a carried record', (s) => { s.meta.knowledgeGraph = { nodes: [{ nodeId: 'n1', sourceAppId: 'messages', recordRefId: 'sms_a' }] }; }, /graph node n1 uses carried record messages\/threads\/sms_a/],
    ['a wrong bank balance', (s) => { app(s, 'banking').balance = '1 đ'; }, /case_f2: banking balance is 1, but .* is 90000/],
    ['a change without a reason', (s) => { s.changes = [{ action: 'remove', path: 'messages/threads/sms_b', reason: '' }]; }, /case_f2: .*needs a reason/],
  ])('reports %s', (_name, break_, expected) => {
    expect(errorsFor(break_)).toMatch(expected);
  });

  it('accepts a backdated record with a reason and a deliberate graph reuse', () => {
    expect(errorsFor((second) => {
      threads(second)[0].messages.push({ ...message('m_old', '01/01/2027 08:00'), backdatedReason: 'hidden before' });
      second.meta.knowledgeGraph = { nodes: [{ nodeId: 'n1', sourceAppId: 'messages', recordRefId: 'sms_a', reusesEarlierRecord: true }] };
    })).toBe('');
  });
});
