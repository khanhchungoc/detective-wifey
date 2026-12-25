import { describe, expect, it } from 'vitest';
import { buildProofCards, findSharedPhone } from './confrontationProof';
import { getEstimatedCardHeight, placeNewNodesBelow } from './graphEngine';
import type { CaseGraphEdge, CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';

const ORDER_TEXT = 'Sản phẩm: 1 Set váy lụa công sở - be, size S\nĐịa chỉ: Sảnh Technosoft, tầng 1, tòa Minh An, 28 Duy Tân, Hà Nội\nSố điện thoại: 0988886677\nThành tiền: 489.000đ';

const node = (nodeId: string, sourceAppId: string, label: string, text: string) =>
  ({ nodeId, type: 'record_clue', label, sourceAppId, messages: [{ recordId: nodeId, text }] }) as unknown as CaseGraphNode;

const order = node('order', 'ecommerce', 'Nguyễn Thị Thu Hương', ORDER_TEXT);
const call = node('call', 'phone', 'Khoa BE', '0988886677\nCuộc gọi đi · 1 phút 36 giây');
const receipt = node('receipt', 'banking', 'Giao dịch: COM NIEU PHO CO', '- 640.000 đ\nThanh toan the');

describe('proof cards', () => {
  it('names the phone number that both linked cards share', () => {
    expect(findSharedPhone(ORDER_TEXT, '0988886677\nCuộc gọi đi')).toBe('0988886677');
    expect(findSharedPhone('0988886677', '0912345678')).toBeUndefined();
    expect(findSharedPhone('00988886677', '0988886677')).toBeUndefined();
    expect(findSharedPhone(undefined, '0988886677')).toBeUndefined();

    const edge = { edgeId: 'e1', sourceNodeId: 'order', targetNodeId: 'call' } as CaseGraphEdge;
    const cards = buildProofCards([edge], [order, call].map(n => ({ ...n, x: 0, y: 0 })) as PlacedNode[]).e1;
    expect(cards.map(card => [card.title, card.sharedFact])).toEqual([
      ['Nguyễn Thị Thu Hương', '0988886677'],
      ['Khoa BE', '0988886677'],
    ]);
  });

  it('skips a card that is no longer on the board', () => {
    const edge = { edgeId: 'e1', sourceNodeId: 'order', targetNodeId: 'gone' } as CaseGraphEdge;
    expect(buildProofCards([edge], [{ ...order, x: 0, y: 0 } as PlacedNode]).e1).toHaveLength(1);
  });
});

describe('evidence card height estimate', () => {
  // Heights measured in Chromium at zoom 1.
  it.each([[order, 303], [call, 175], [receipt, 173]] as const)('covers the rendered card', (card, rendered) => {
    expect(getEstimatedCardHeight(card)).toBeGreaterThanOrEqual(rendered - 1);
  });

  it('drops a new row below a tall shipping label', () => {
    const row = [
      { ...order, x: 608, y: 545 },
      { ...receipt, x: 914, y: 700 },
    ] as PlacedNode[];
    const [placed] = placeNewNodesBelow(row, [call]);
    expect(placed.y).toBeGreaterThan(545 + 303);
  });
});
