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

  it('leaves the locked chat out of the list and the badges', () => {
    expect(hidden).toHaveLength(1);
    const html = renderToStaticMarkup(
      <InternetMessagingApp
        caseData={createAppContext(config, 'internet-messaging')}
        unlockedChallenges={new Set()}
        onTagSuspect={() => {}}
        onReturnHome={() => {}}
      />,
    );
    expect(html).not.toContain(hidden[0].lastMessage);
    expect(html).not.toContain('Nhập PIN');

    const locked = getAppBadgeCount('internet-messaging', config.appsData, config.lockChallenges);
    const open = getAppBadgeCount('internet-messaging', config.appsData, config.lockChallenges, unlocked);
    expect(open - locked).toBe(hidden[0].unreadCount ?? 0);
  });
});
