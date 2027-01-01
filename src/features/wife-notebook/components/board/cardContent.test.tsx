import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { planCardContent } from './cardContent';
import { EvidenceContextModal } from '../EvidenceContextModal';
import type { PlacedNode } from '../../types';

const node = (texts: string[]): PlacedNode => ({
  nodeId: 'n', type: 'record_clue', label: 'Khoa BE', sourceAppId: 'internet-messaging', conversationId: 'c', x: 0, y: 0,
  messages: texts.map((text, i) => ({ recordId: `m${i}`, text, eventDate: '28/09', eventTime: `12:0${i}` })),
});
const rows = (plan: ReturnType<typeof planCardContent>) => plan.blocks.reduce((sum, block) =>
  sum + (block.time ? 1 : 0) + block.lines.reduce((total, line) => total + line.rows, 0), 0);

describe('planCardContent', () => {
  it('shows everything and no +N when it fits', () => {
    const plan = planCardContent(node(['Em đến rồi', 'Ok em']));
    expect(plan.hidden).toBe(0);
    expect(plan.blocks.map(block => block.id)).toEqual(['m0', 'm1']);
  });

  it('keeps within 7 lines, newest messages first, and counts the rest in +N', () => {
    const plan = planCardContent(node(['một', 'hai', 'ba', 'bốn', 'năm', 'sáu']));
    expect(rows(plan)).toBeLessThanOrEqual(7);
    expect(plan.blocks.map(block => block.id)).toEqual(['m3', 'm4', 'm5']);
    expect(plan.hidden).toBe(3);
    expect(plan.hiddenEntryId).toBe('m0');
  });

  it('never cuts the phone number that links cards, even in old or long messages', () => {
    const long = `${'Anh nhớ mang theo đồ và đến đúng giờ nhé '.repeat(5)}gọi 0988886677`;
    const plan = planCardContent(node([long, 'hai', 'ba', 'bốn', 'năm', 'sáu']));
    expect(rows(plan)).toBeLessThanOrEqual(7);
    const shown = plan.blocks.find(block => block.id === 'm0')?.lines[0].text;
    expect(shown).toMatch(/^….*gọi 0988886677$/);
    expect(plan.hidden).toBeGreaterThan(0);
  });
});

describe('measured line width', () => {
  it('does not count a line as hidden when the card font shows it whole', () => {
    const call = { ...node([]), sourceAppId: 'phone', messages: undefined, conversationId: undefined,
      subtitle: '0988886677\nCuộc gọi đi · 1 phút 36 giây' };
    // Without a canvas the cautious guess cuts the second line.
    expect(planCardContent(call).hidden).toBe(1);
    // Pangolin 13px is narrower than the guess.
    const context = { font: '', measureText: (text: string) => ({ width: text.length * 5.5 }) };
    vi.stubGlobal('document', { fonts: { check: () => true }, createElement: () => ({ getContext: () => context }) });
    try {
      expect(planCardContent(call).hidden).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('full view', () => {
  const deleteButtons = (onDeleteMessage?: (id: string) => void) => renderToStaticMarkup(
    <EvidenceContextModal node={node(['một', 'hai'])} onClose={vi.fn()} onDeleteMessage={onDeleteMessage} />,
  ).match(/aria-label="Xóa[^"]*"/g) ?? [];

  it('offers a delete button for each pinned message', () => {
    expect(deleteButtons(vi.fn())).toHaveLength(2);
    expect(deleteButtons()).toHaveLength(0);
  });
});
