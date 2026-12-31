import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MessagingInboxView } from './components/MessagingInboxView';
import { readMessagingData } from './data';
import { loadCase } from '../../features/case-runtime';

describe('Zola hidden chat PIN lock (Level 2)', () => {
  it('masks locked thread preview and reveals it only when unlocked', () => {
    const case02 = loadCase('case_02');
    const data = readMessagingData(case02.appsData['internet-messaging']);
    const otherThreads = data.otherThreads ?? [];

    const lockedHtml = renderToStaticMarkup(
      <MessagingInboxView
        caseId="case_02"
        contacts={data.contacts ?? []}
        threads={otherThreads}
        onSelectThread={vi.fn()}
        isThreadLocked={(thread) => Boolean(thread.lockChallengeId)}
        onTagSuspect={vi.fn()}
        onReturnHome={vi.fn()}
      />,
    );

    expect(lockedHtml).toContain('0909 888 999');
    expect(lockedHtml).toContain('Nội dung đã ẩn • Nhập PIN để xem');
    expect(lockedHtml).toContain('Trò chuyện đã khóa PIN');
    expect(lockedHtml).not.toContain('Chiếc hồi chiều đeo hợp với em lắm');

    const unlockedHtml = renderToStaticMarkup(
      <MessagingInboxView
        caseId="case_02"
        contacts={data.contacts ?? []}
        threads={otherThreads}
        onSelectThread={vi.fn()}
        isThreadLocked={() => false}
        onTagSuspect={vi.fn()}
        onReturnHome={vi.fn()}
      />,
    );

    expect(unlockedHtml).toContain('Chiếc hồi chiều đeo hợp với em lắm');
    expect(unlockedHtml).not.toContain('Nội dung đã ẩn • Nhập PIN để xem');
  });
});
