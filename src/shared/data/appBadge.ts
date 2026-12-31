import { isHiddenThread, type LockableThread, type ThreadLock } from './hiddenThread';
import { number, record, records } from './read';

const sumUnread = (threads: unknown) => records(threads).reduce((total, thread) => total + number(thread.unreadCount), 0);
const badgeField = (data: Record<string, unknown>) => Math.max(0, Math.floor(number(data.unreadBadge)));

/**
 * Home-screen badge for an app, derived only from level data. Mirrors what the app shows inside.
 * `appsData` is the case payload map (keyed like CaseConfig.appsData). Hidden chats are not counted.
 */
export function getAppBadgeCount(
  appId: string,
  appsData: Record<string, unknown>,
  locks: readonly ThreadLock[] = [],
  unlocked: ReadonlySet<string> = new Set(),
): number {
  switch (appId) {
    case 'internet-messaging': {
      const data = record(appsData['internet-messaging']);
      return sumUnread([...records(data.threads), ...records(data.otherThreads)]
        .filter((thread) => !isHiddenThread(thread as LockableThread, locks, unlocked)));
    }
    case 'messages': {
      const messages = record(appsData.messages);
      return sumUnread(Array.isArray(messages.threads) ? messages.threads : record(appsData.comms).threads);
    }
    case 'phone':
    case 'comms':
      return badgeField({ ...record(appsData.comms), ...record(appsData.phone) });
    default:
      return badgeField(record(appsData[appId]));
  }
}
