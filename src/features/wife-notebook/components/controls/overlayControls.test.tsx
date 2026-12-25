import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NotebookOverlayControls } from '../NotebookOverlayControls';

function render(verifiedKeyCount: number, requiredKeyCount: number) {
  return renderToStaticMarkup(
    <NotebookOverlayControls
      placedCount={5}
      verifiedKeyCount={verifiedKeyCount}
      requiredKeyCount={requiredKeyCount}
      activeUndo={null}
      onCenterCluster={vi.fn()}
      onClose={vi.fn()}
      onAutoArrange={vi.fn()}
      onOpenConfrontation={vi.fn()}
      onPauseUndoTimer={vi.fn()}
      onResumeUndoTimer={vi.fn()}
      onExecuteUndo={vi.fn()}
    />,
  );
}

describe('notebook overlay controls', () => {
  it('labels the tally and keeps Đối chất plain until every key link is verified', () => {
    for (const html of [render(2, 3), render(0, 0)]) {
      expect(html).toContain('5 manh mối');
      expect(html).toContain('aria-label="Đối chất"');
      expect(html).not.toContain('Đủ chứng cứ');
    }
  });

  it('shows the ready stamp and announces it in the accessible name', () => {
    const html = render(3, 3);
    expect(html).toContain('aria-label="Đối chất - đủ chứng cứ"');
    expect(html).toContain('Đủ chứng cứ');
    expect(html).toContain('3/3 mắt xích');
  });
});
