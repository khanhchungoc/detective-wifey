import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { getAppBadgeCount } from '../../shared/data/appBadge';
import { isHiddenThread } from '../../shared/data/hiddenThread';
import { createAppContext } from '../../bootstrap/appContext';
import { loadCase } from '../../features/case-runtime';
import { InternetMessagingApp } from './InternetMessagingApp';
import { readMessagingData } from './data';

describe.each(['case_02', 'case_03'])('Zola hidden chat (%s)', (caseId) => {
  const config = loadCase(caseId);
  const data = readMessagingData(config.appsData['internet-messaging']);
  const all = [...(data.threads ?? []), ...(data.otherThreads ?? [])];
  const hidden = all.filter((thread) => isHiddenThread(thread, config.lockChallenges));
  const unlocked = new Set(config.lockChallenges.map((lock) => lock.challengeId));

  it('leaves the locked chat out of the list and the badges, even after unlock', () => {
    expect(hidden).toHaveLength(1);
    for (const unlockedChallenges of [new Set<string>(), unlocked]) {
      const html = renderToStaticMarkup(
        <InternetMessagingApp
          caseData={createAppContext(config, 'internet-messaging')}
          unlockedChallenges={unlockedChallenges}
          onTagSuspect={() => {}}
          onReturnHome={() => {}}
        />,
      );
      expect(html).not.toContain(hidden[0].lastMessage);
      expect(html).not.toContain('Nhập PIN');
    }

    const inList = all.filter((thread) => !hidden.includes(thread))
      .reduce((total, thread) => total + (thread.unreadCount ?? 0), 0);
    expect(getAppBadgeCount('internet-messaging', config.appsData, config.lockChallenges)).toBe(inList);
  });
});
