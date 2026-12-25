import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CARD_WIDTH, PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnRoute, getEstimatedCardHeight } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { ClueTimelineRail, parseNodeToTimelineEntries } from '../ClueTimelineRail';
import { getCardKind } from './cardKind';
import { findNewKeyEdgeIds } from './keyMatchRule';
import { danglingPath } from './LooseString';

const card = (x: number, y: number, height = 180) => ({ x, y, height });

/** Points of the route that fall on the text area of a card (everything below the pin strip). */
function hits(a: ReturnType<typeof card>, b: ReturnType<typeof card>) {
  const { points } = calculateYarnRoute(
    a.x + PIN_OFFSET_X, a.y + PIN_OFFSET_Y, b.x + PIN_OFFSET_X, b.y + PIN_OFFSET_Y, true,
  );
  return points.filter(([px, py]) => [a, b].some(c =>
    px > c.x && px < c.x + CARD_WIDTH && py > c.y + 10 && py < c.y + c.height));
}

describe('yarn routing', () => {
  it.each([
    ['directly below', card(600, 200), card(600, 412)],
    ['directly above', card(600, 412), card(600, 200)],
    ['below and offset right', card(600, 200), card(680, 420)],
    ['below and offset left', card(700, 200), card(600, 420)],
    ['far below', card(600, 100), card(640, 800)],
    ['same row neighbours', card(600, 300), card(804, 300)],
    ['same row, reversed', card(804, 300), card(600, 300)],
    ['diagonal', card(300, 100), card(900, 600)],
    ['diagonal upward', card(300, 600), card(504, 100)],
  ])('keeps clear of both linked cards: %s', (_name, a, b) => {
    expect(hits(a, b)).toEqual([]);
  });

  it('starts and ends on the pins', () => {
    const route = calculateYarnRoute(688, 615, 688, 203, false);
    expect(route.pathD.startsWith('M 688 615 ')).toBe(true);
    expect(route.pathD.endsWith(' 688 203')).toBe(true);
  });

  it('dangles the loose pairing end beside the card', () => {
    expect(danglingPath(688, 203).startsWith('M 688 203 ')).toBe(true);
  });
});

describe('card types', () => {
  it.each([
    ['banking', 'receipt'],
    ['ecommerce', 'shipping'],
    ['phone', 'call'],
    ['internet-messaging', 'chat'],
    ['messages', 'chat'],
    ['photos', 'paper'],
    [undefined, 'paper'],
  ])('maps %s to %s', (app, kind) => {
    expect(getCardKind(app)).toBe(kind);
  });

  const render = (sourceAppId: string, subtitle: string) => renderToStaticMarkup(
    <ClueTimelineRail
      entries={parseNodeToTimelineEntries({ sourceAppId, subtitle })}
      variant={getCardKind(sourceAppId)}
      truncateLongEntries
      onInspectEntry={() => undefined}
    />,
  );

  it('never clamps the amount, phone number or call line', () => {
    const receipt = render('banking', '- 640.000 đ\nThanh toan the');
    expect(receipt).toContain('data-receipt-total');
    expect(receipt).not.toContain('line-clamp');
    const call = render('phone', '0988886677\nCuộc gọi đi · 1 phút 36 giây');
    expect(call).toContain('0988886677');
    expect(call).not.toContain('line-clamp');
  });

  it('clamps only the prose lines of a long shipping label', () => {
    const html = render('ecommerce', [
      'Sản phẩm: 1 Set váy lụa công sở màu be size S kèm thiệp chúc mừng viết tay',
      'Địa chỉ: Sảnh Technosoft, 28 Duy Tân, Cầu Giấy, Hà Nội',
      'Số điện thoại: 0988886677',
      'Thành tiền: 1.250.000 đ',
    ].join('\n'));
    expect(html.match(/line-clamp-2/g)).toHaveLength(2);
    expect(html).toContain('Xem thêm');
    expect(html).toContain('1.250.000 đ');
  });

  it('reserves more height for longer evidence', () => {
    const node = (subtitle: string): PlacedNode => ({ nodeId: 'n', type: 'record_clue', label: 'x', subtitle, x: 0, y: 0 });
    expect(getEstimatedCardHeight(node('a\nb\nc\nd\ne'))).toBeGreaterThan(getEstimatedCardHeight(node('a')));
  });
});

describe('KHOP trigger rule', () => {
  it('stays quiet on first mount, so restored links never stamp', () => {
    expect(findNewKeyEdgeIds(null, ['e1', 'e2'])).toEqual([]);
  });

  it('reports only links that were not verified before', () => {
    expect(findNewKeyEdgeIds(new Set(['e1']), ['e1', 'e2'])).toEqual(['e2']);
    expect(findNewKeyEdgeIds(new Set(['e1', 'e2']), ['e1'])).toEqual([]);
  });
});
