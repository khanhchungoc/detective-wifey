import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { UndoAction } from '../../types';
import { NotebookOverlayControls } from '../NotebookOverlayControls';

function render(verifiedKeyCount: number, requiredKeyCount: number, mode: { isPairing?: boolean; isStringSelected?: boolean; undoMessage?: string } = {}) {
  return renderToStaticMarkup(
    <NotebookOverlayControls
      placedCount={5}
      verifiedKeyCount={verifiedKeyCount}
      requiredKeyCount={requiredKeyCount}
      activeUndo={mode.undoMessage ? { id: 'u', type: 'card', message: mode.undoMessage } as UndoAction : null}
      isPairing={Boolean(mode.isPairing)}
      isStringSelected={Boolean(mode.isStringSelected)}
      onCancelPairing={vi.fn()}
      onCutString={vi.fn()}
      onClearString={vi.fn()}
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
      expect(html).not.toContain('data-ready');
    }
  });

  it('keeps the bar to the count and icons, and offers undo inside it', () => {
    const plain = render(1, 3);
    expect(plain).toContain('1/3</button>');
    expect(plain).not.toContain('>5 manh mối<');
    expect(plain).not.toContain('data-undo-action');
    const undo = render(1, 3, { undoMessage: 'Đã xếp gọn các thẻ.' });
    expect(undo).toContain('aria-label="Hoàn tác: Đã xếp gọn các thẻ."');
  });

  it('marks the ready state and announces it in the accessible name', () => {
    const html = render(3, 3);
    expect(html).toContain('aria-label="Đối chất - đủ chứng cứ"');
    expect(html).toContain('data-ready');
    expect(html).toContain('3/3 mắt xích');
  });

  it('reuses the one bar for pairing and for a selected string, and always keeps Đối chất and close', () => {
    const pairing = render(1, 3, { isPairing: true });
    expect(pairing).toContain('Chạm thẻ thứ hai');
    expect(pairing).toContain('Huỷ');
    expect(pairing).not.toContain('Xếp gọn');
    const string = render(1, 3, { isStringSelected: true });
    expect(string).toContain('Cắt dây');
    for (const html of [pairing, string]) {
      expect(html).toContain('aria-label="Đối chất"');
      expect(html).toContain('Đóng sổ tay của vợ');
    }
  });
});
