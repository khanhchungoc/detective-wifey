import type { CaseMaster } from '../../shared/contracts/case-schema';
import type { LevelParts } from '../../data/cases/shared/composeLevel';

/** A second husband with two chained levels. Proves the chain code depends on no real story. */
export const fakeHusband = {
  husband: { husbandId: 'husband_fake', fullName: 'Fake Man', shortName: 'Man', handle: 'man', initials: 'FM', phone: '0', wifePersonId: 'person_w' },
  people: [{ personId: 'person_a', legalName: 'A' }, { personId: 'person_b', legalName: 'B' }],
  orgs: [],
} as unknown as CaseMaster;

const meta = (caseId: string, levelNumber: number, narrativeDate: string) => ({
  caseId,
  husbandId: 'husband_fake',
  levelNumber,
  narrativeDate,
  catalog: { title: caseId, snippet: caseId },
  allowedStrikes: 5,
  deviceMetadata: { narrativeTime: '22:00' },
  activeAppIds: ['messages', 'photos', 'banking'],
  grayedOutAppIds: ['banking'],
  suspectPool: [],
});

const thread = (threadId: string, contactId: string, unreadCount: number, ...messages: Array<[string, string]>) => ({
  threadId, contactId, unreadCount, messages: messages.map(([messageId, timestamp]) => ({ messageId, timestamp })),
});

/** Fresh objects on every call, so a test may break them. */
export function fakeLevels(): [LevelParts, LevelParts] {
  const first: LevelParts = {
    meta: meta('case_f1', 0, '2027-01-10'),
    contacts: [{ contactId: 'c_a', personId: 'person_a', savedName: 'A' }, { contactId: 'c_b', personId: 'person_b', savedName: 'B' }],
    apps: {
      messages: { threads: [thread('sms_a', 'c_a', 1, ['m1', '10/01/2027 09:00']), thread('sms_b', 'c_b', 1, ['m2', '10/01/2027 10:00'])] },
      photos: { albums: [{ id: 'album', photos: [{ id: 'p1', date: '10/01' }] }] },
      banking: { balance: '100.000 đ', transactions: [{ id: 't1', date: '10/01/2027', amount: '-5.000 đ' }] },
    },
  };
  const second: LevelParts = {
    previous: first,
    meta: meta('case_f2', 1, '2027-02-20'),
    contacts: [{ contactId: 'c_a', personId: 'person_a', savedName: 'A' }],
    apps: {
      messages: { threads: [thread('sms_a', 'c_a', 2, ['m3', '20/02/2027 09:00'])] },
      photos: { albums: [{ id: 'album', photos: [{ id: 'p2', date: '20/02' }] }] },
      banking: { balance: '90.000 đ', transactions: [{ id: 't2', date: '20/02/2027', amount: '-10.000 đ' }] },
    },
  };
  return [first, second];
}
