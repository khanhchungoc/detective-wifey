/** A chat behind a lock is hidden from every list and count until its challenge is solved. */
export interface LockableThread {
  threadId?: unknown;
  lockChallengeId?: unknown;
}

export interface ThreadLock {
  challengeId: string;
  targetType: string;
  targetId: string;
}

export function threadLockId(thread: LockableThread, locks: readonly ThreadLock[] = []): string | undefined {
  if (typeof thread.lockChallengeId === 'string') return thread.lockChallengeId;
  return locks.find((lock) => lock.targetType === 'chat' && lock.targetId === thread.threadId)?.challengeId;
}

export function isHiddenThread(
  thread: LockableThread,
  locks: readonly ThreadLock[] = [],
  unlocked: ReadonlySet<string> = new Set(),
): boolean {
  const lockId = threadLockId(thread, locks);
  return Boolean(lockId && !unlocked.has(lockId));
}
