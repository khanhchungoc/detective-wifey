import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GameToast } from './GameToast';

describe('GameToast', () => {
  it('keeps the live region mounted, so a screen reader hears the first message', () => {
    const empty = renderToStaticMarkup(<GameToast message={null} />);
    expect(empty).toContain('role="status"');
    expect(empty).not.toContain('data-game-toast');
  });

  it('shows one line on paper that never takes a touch', () => {
    const html = renderToStaticMarkup(<GameToast message="Đã ghim" />);
    expect(html).toContain('Đã ghim');
    expect(html).toContain('bg-game-paper');
    expect(html).toContain('pointer-events-none');
  });
});
