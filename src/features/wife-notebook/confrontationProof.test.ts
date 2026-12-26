import { describe, expect, it } from 'vitest';
import { findSharedPhone } from './confrontationProof';
import { getEstimatedCardHeight, placeNewNodesBelow } from './graphEngine';
import type { CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';

const ORDER_TEXT = 'Sản phẩm: 1 Set váy lụa công sở - be, size S\nĐịa chỉ: Sảnh Technosoft, tầng 1, tòa Minh An, 28 Duy Tân, Hà Nội\nSố điện thoại: 0988886677\nThành tiền: 489.000đ';

const node = (nodeId: string, sourceAppId: string, label: string, text: string) =>
  ({ nodeId, type: 'record_clue', label, sourceAppId, messages: [{ recordId: nodeId, text }] }) as unknown as CaseGraphNode;

const order = node('order', 'ecommerce', 'Nguyễn Thị Thu Hương', ORDER_TEXT);
const call = node('call', 'phone', 'Khoa BE', '0988886677\nCuộc gọi đi · 1 phút 36 giây');
const receipt = node('receipt', 'banking', 'Giao dịch: COM NIEU PHO CO', '- 640.000 đ\nThanh toan the');

describe('shared phone number', () => {
  it('finds the number that both linked cards show', () => {
    expect(findSharedPhone(ORDER_TEXT, '0988886677\nCuộc gọi đi')).toBe('0988886677');
    expect(findSharedPhone('0988886677', '0912345678')).toBeUndefined();
    expect(findSharedPhone('00988886677', '0988886677')).toBeUndefined();
    expect(findSharedPhone(undefined, '0988886677')).toBeUndefined();
  });
});

describe('evidence card height estimate', () => {
  // Heights measured in Chromium at zoom 1.
  it.each([[order, 203], [call, 146], [receipt, 136]] as const)('covers the rendered card', (card, rendered) => {
    expect(getEstimatedCardHeight(card)).toBeGreaterThanOrEqual(rendered - 1);
  });

  it('drops a new row below a tall order card', () => {
    const row = [
      { ...order, x: 608, y: 545 },
      { ...receipt, x: 914, y: 700 },
    ] as PlacedNode[];
    const [placed] = placeNewNodesBelow(row, [call]);
    expect(placed.y).toBeGreaterThan(545 + 203);
  });
});
