import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createAppContext } from '../../bootstrap/appContext';
import { loadCase } from '../../features/case-runtime';
import { InternetMessagingApp } from './InternetMessagingApp';

// No DOM in unit tests: run mount effects during the server render.
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return { ...actual, useEffect: (effect: () => void) => { effect(); }, useLayoutEffect: () => {} };
});

const config = loadCase('case_03');
const render = (unlocked: string[], onRequestUnlock: (id: string) => void) => renderToStaticMarkup(
  <InternetMessagingApp
    caseData={createAppContext(config, 'internet-messaging')}
    initialThreadId="thread_l3_oanh"
    unlockedChallenges={new Set(unlocked)}
    onRequestUnlock={onRequestUnlock}
    onTagSuspect={() => {}}
    onReturnHome={() => {}}
  />,
);

describe('Zola opened from a notification of a hidden chat', () => {
  it('asks for the PIN and keeps the chat hidden', () => {
    const onRequestUnlock = vi.fn();
    const html = render([], onRequestUnlock);
    expect(onRequestUnlock).toHaveBeenCalledWith('lock_zola_chat');
    expect(html).not.toContain('0909 888 999');
    expect(html).not.toContain('Chiếc hồi chiều');
  });

  it('opens the chat without a PIN once it is unlocked', () => {
    const onRequestUnlock = vi.fn();
    expect(render(['lock_zola_chat'], onRequestUnlock)).toContain('Chiếc hồi chiều');
    expect(onRequestUnlock).not.toHaveBeenCalled();
  });
});
