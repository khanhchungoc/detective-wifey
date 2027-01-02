import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { loadCase } from '../features/case-runtime';
import type { GameStateRepository } from '../features/session';
import { GameRoot } from './GameRoot';

type Unlock = (appId?: string, threadId?: string) => void;
const shell = vi.hoisted(() => ({ unlock: undefined as undefined | ((appId?: string, threadId?: string) => void) }));
vi.mock('../shell', () => ({
  PhoneShell: (props: { onUnlockPhone: Unlock }) => {
    shell.unlock = props.onUnlockPhone;
    return null;
  },
  isNotificationHintSeen: () => false,
}));

/** Taps a lock screen notification and returns the apps the session saved as open. */
async function openedBy(caseId: string, appId: string, threadId?: string) {
  const saveActiveSession = vi.fn(async () => {});
  const repository = { saveActiveSession } as unknown as GameStateRepository;
  renderToStaticMarkup(createElement(GameRoot, {
    repository, initialCaseConfig: loadCase(caseId), initialStage: 'phone-lockscreen',
  }));
  shell.unlock?.(appId, threadId);
  await new Promise(resolve => setTimeout(resolve));
  return (saveActiveSession.mock.calls as unknown as Array<[{ activeApp: string }]>).map(([session]) => session.activeApp);
}

describe('lock screen notification tap', () => {
  it('lands on the home screen in Level 0', async () => {
    expect(await openedBy('case_00', 'messages')).toEqual([]);
  });

  it('opens the app in later levels', async () => {
    expect(await openedBy('case_01', 'internet-messaging', 'thread_004')).toEqual(['internet-messaging']);
  });
});
