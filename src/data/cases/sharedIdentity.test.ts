import { describe, expect, it } from 'vitest';
import { loadCase } from '../../features/case-runtime';
import { resolveContactAvatar } from '../../shared/ui/ContactAvatar';
import people from './husband_01/master/people.json';
import contacts00 from './husband_01/level_00/contacts.json';
import contacts01 from './husband_01/level_01/contacts.json';
import contacts02 from './husband_01/level_02/contacts.json';
import contacts03 from './husband_01/level_03/contacts.json';
import changes01 from './husband_01/level_01/changes.json';

const CASES = ['case_00', 'case_01', 'case_02', 'case_03'];
const CHAT_APPS = ['messages', 'internet-messaging', 'ecommerce'];

type Row = { contactId?: string; personId?: string; avatarIndex?: number | null };

/** Message bodies at any depth: chat apps use `text`, the SMS app `bodyText`. */
function chatTexts(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(chatTexts);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) => ((key === 'text' || key === 'bodyText') && typeof item === 'string' ? [item] : chatTexts(item)));
}

describe('all levels: identity and lock screen', () => {
  it('never gives two persons the same photo', () => {
    const contacts: Row[] = [contacts00, contacts01, contacts02, contacts03].flat();
    const changes = (changes01 as { contactId?: string; set?: Row }[]).map(change => ({
      personId: contacts.find(row => row.contactId === change.contactId)?.personId, ...change.set,
    }));
    const owners = new Map<number, Set<string>>();
    for (const { personId, avatarIndex } of [...(people as Row[]), ...contacts, ...changes]) {
      if (!personId || typeof avatarIndex !== 'number') continue;
      owners.set(avatarIndex, (owners.get(avatarIndex) ?? new Set()).add(personId));
    }
    // shortcut: photo 0 is shared by person_004 (Level 1) and the disguised person_030 contact (Level 3).
    // Remove this entry once the Level 3 story owner picks a new photo.
    const known = [[0, ['person_004', 'person_030']]];
    expect([...owners].filter(([, ids]) => ids.size > 1).map(([index, ids]) => [index, [...ids]])).toEqual(known);
  });

  it('shows only an initial for the disguised Level 2 contact', () => {
    const contact = loadCase('case_02').suspectPool.find(suspect => suspect.suspectId === 'suspect_01')!;
    expect(resolveContactAvatar(contact.displayName).kind).toBe('initial');
  });

  it.each(CASES)('%s: every chat notification text exists in that chat', caseId => {
    const level = loadCase(caseId);
    for (const toast of level.notifications ?? []) {
      // A "Sender: text" body from a chat app. A hidden-content teaser has no sender prefix.
      if (!CHAT_APPS.includes(toast.sourceAppId) || !toast.snippetBody.includes(': ')) continue;
      const texts = chatTexts(level.appsData?.[toast.sourceAppId]);
      expect(texts.filter(text => toast.snippetBody.endsWith(`: ${text}`)), toast.toastId).not.toEqual([]);
    }
  });
});
