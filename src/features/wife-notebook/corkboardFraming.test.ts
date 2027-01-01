import { describe, expect, it } from 'vitest';
import { frameCardsForFocus, type CardBox } from './corkboardState';
import type { CorkboardViewport } from './types';

const phone = { width: 390, height: 664 };
const card = (nodeId: string, x: number, y: number, height = 190): CardBox => ({ nodeId, x, y, width: 180, height });

function expectFullyVisible(view: CorkboardViewport | null, boxes: CardBox[]) {
  expect(view).not.toBeNull();
  const { x, y, zoom } = view!;
  expect(zoom).toBeGreaterThanOrEqual(0.92);
  expect(zoom).toBeLessThanOrEqual(1);
  for (const box of boxes) {
    expect((box.x - x) * zoom + phone.width / 2).toBeGreaterThanOrEqual(16 - 0.01);
    expect((box.x + box.width - x) * zoom + phone.width / 2).toBeLessThanOrEqual(phone.width - 16 + 0.01);
    expect((box.y - y) * zoom + phone.height / 2).toBeGreaterThanOrEqual(120 - 0.01);
    expect((box.y + box.height - y) * zoom + phone.height / 2).toBeLessThanOrEqual(phone.height - 110 + 0.01);
  }
}

describe('frameCardsForFocus', () => {
  it('shows both of two side-by-side cards', () => {
    const cards = [card('a', 700, 500), card('b', 908, 500)];
    expectFullyVisible(frameCardsForFocus(cards, phone, 'a'), cards);
  });

  it('shows all of a 2x2 layout, also for a tap on the bare board', () => {
    const cards = [card('a', 700, 400), card('b', 908, 400), card('c', 700, 622), card('d', 908, 622)];
    expectFullyVisible(frameCardsForFocus(cards, phone), cards);
  });

  it('frames the tapped card with its nearest neighbour when there are too many', () => {
    const cards = [0, 1, 2, 3, 4, 5].map(i => card(`n${i}`, 100 + i * 204, 500));
    const view = frameCardsForFocus(cards, phone, 'n0');
    expectFullyVisible(view, cards.slice(0, 2));
  });

  it('does not shrink text below 0.92 zoom: a tall 2x2 falls back to the tapped pair', () => {
    const cards = [card('a', 700, 400, 260), card('b', 908, 400, 260), card('c', 700, 692, 260), card('d', 908, 692, 260)];
    expect(frameCardsForFocus(cards, phone)).toBeNull();
    expectFullyVisible(frameCardsForFocus(cards, phone, 'a'), cards.slice(0, 2));
  });

  it('returns null when not even a pair fits, or no card was tapped', () => {
    const far = [card('a', 100, 100), card('b', 1200, 900)];
    expect(frameCardsForFocus(far, phone, 'a')).toBeNull();
    expect(frameCardsForFocus(far, phone)).toBeNull();
    expect(frameCardsForFocus([], phone)).toBeNull();
  });
});
