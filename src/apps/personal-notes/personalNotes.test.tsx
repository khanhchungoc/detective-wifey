import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PersonalNotesApp } from './PersonalNotesApp';
import { extractNoteMeta, filterNotes, groupNotes, readAppData } from './data';
import { husbandFixture } from '../../tests/helpers/husbandFixture';
import type { AppCaseContext } from '../../shared/contracts/app-contracts';

const sampleRawData = {
  notes: [
    {
      id: 'note_001',
      title: 'Việc tuần sau',
      content: '15/10 10:30\nHọp sprint T2; xem lỗi hoàn tiền; trả sách cho Nam.',
    },
    {
      id: 'note_007',
      title: 'Giặt chăn',
      content: 'Giặt riêng, phơi nắng buổi sáng, chiều kiểm tra lại.',
      date: '22/09',
    },
    {
      id: 'note_l2_01',
      title: 'Note nhanh',
      content: '- Trả tiền ăn nhóm 95\n- Pass mấy chỗ giấu: đổi hết sang BD chị (4 số)',
      clueRefId: 'CLUE-NOTE-01',
    },
    {
      id: 'note_pin',
      title: 'Ghi chú ưu tiên',
      content: '8/6/26\nKiểm tra lịch hẹn cuối tuần.',
      isPinned: true,
    },
  ],
};

function makeCaseContext(appsData: Record<string, unknown> = { 'personal-notes': sampleRawData }): AppCaseContext {
  return {
    caseId: 'case_01',
    husband: husbandFixture,
    levelNumber: 1,
    suspectPool: [],
    lockChallenges: [],
    appsData,
  };
}

describe('PersonalNotesApp data helpers & dark Liquid Glass UI', () => {
  it('extracts leading date lines, explicit dates, pinned groups, and fallback groups', () => {
    const { notes } = readAppData(sampleRawData);
    expect(notes).toHaveLength(4);

    const firstMeta = extractNoteMeta(notes[0]);
    expect(firstMeta.displayDate).toBe('15/10 10:30');
    expect(firstMeta.eventDate).toBe('15/10');
    expect(firstMeta.eventTime).toBe('10:30');
    expect(firstMeta.readerBody).toBe('Họp sprint T2; xem lỗi hoàn tiền; trả sách cho Nam.');
    expect(firstMeta.groupLabel).toBe('Tháng 10');

    const secondMeta = extractNoteMeta(notes[1]);
    expect(secondMeta.displayDate).toBe('22/09');
    expect(secondMeta.groupLabel).toBe('Tháng 9');

    const thirdMeta = extractNoteMeta(notes[2]);
    expect(thirdMeta.displayDate).toBe('');
    expect(thirdMeta.previewSnippet).toBe('Trả tiền ăn nhóm 95');
    expect(thirdMeta.groupLabel).toBe('Gần đây');

    const groups = groupNotes(notes);
    expect(groups.map((g) => g.label)).toEqual(['Đã ghim', 'Tháng 10', 'Tháng 9', 'Gần đây']);
  });

  it('filters notes case-insensitively by title, content, or date', () => {
    const { notes } = readAppData(sampleRawData);
    expect(filterNotes(notes, 'giặt')).toHaveLength(1);
    expect(filterNotes(notes, '15/10')).toHaveLength(1);
    expect(filterNotes(notes, 'hoàn tiền')).toHaveLength(1);
    expect(filterNotes(notes, '')).toHaveLength(4);
  });

  it('renders dark iOS Notes grouped layout without spoiler badges or forbidden typography classes', () => {
    const html = renderToStaticMarkup(
      <PersonalNotesApp
        caseData={makeCaseContext()}
        onTagSuspect={vi.fn()}
        onReturnHome={vi.fn()}
        unlockedChallenges={new Set()}
      />,
    );

    expect(html).toContain('Ghi chú');
    expect(html).toContain('4 ghi chú · iCloud');
    expect(html).toContain('Đã ghim');
    expect(html).toContain('Tháng 10');
    expect(html).toContain('Tháng 9');
    expect(html).toContain('Gần đây');
    expect(html).toContain('Việc tuần sau');
    expect(html).toContain('Tìm kiếm');

    // Zero-spoiler invariant
    expect(html).not.toContain('Bảo mật');
    expect(html).not.toContain('DANH SÁCH GHI CHÚ BÍ MẬT');

    // Design system typography rules
    expect(html).not.toMatch(/\b(text-xs|text-sm|text-base|font-mono)\b/);
  });
});
