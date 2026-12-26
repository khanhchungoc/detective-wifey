import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CaughtGameOverModal } from './CaughtGameOverModal';

const RAW_EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const EM_DASH_REGEX = /[\u2014\u2013]/;

describe('CaughtGameOverModal', () => {
  it('renders nothing when closed', () => {
    const html = renderToStaticMarkup(
      <CaughtGameOverModal
        isOpen={false}
        maxStrikes={5}
        onRestart={vi.fn()}
      />,
    );
    expect(html).toBe('');
  });

  it('renders in-game dossier alertdialog over mobile shell with strike meter and actions', () => {
    const html = renderToStaticMarkup(
      <CaughtGameOverModal
        isOpen
        husbandName="Hoàng Nam"
        levelNumber={1}
        maxStrikes={5}
        onRestart={vi.fn()}
        onBackToLevels={vi.fn()}
      />,
    );

    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Chồng đã phát hiện!');
    expect(html).toContain('Hoàng Nam đã phát hiện bạn đang lén xem điện thoại');
    expect(html).toContain('Chơi lại Màn 1');
    expect(html).toContain('Chọn màn chơi');
    expect(html).toContain('bg-game-dossier');
    expect(html).not.toContain('border-t-game-crimson');
    expect(html.match(/data-strike-lost/g)).toHaveLength(5);
    expect(html).toContain('game-btn-primary');
    expect(RAW_EMOJI_REGEX.test(html)).toBe(false);
    expect(EM_DASH_REGEX.test(html)).toBe(false);
  });

  it('renders passcode-exhaustion copy when reason is passcode and confrontation copy when reason is confrontation', () => {
    const passcodeHtml = renderToStaticMarkup(
      <CaughtGameOverModal
        isOpen
        husbandName="Hoàng Nam"
        maxStrikes={4}
        reason="passcode"
        onRestart={vi.fn()}
      />,
    );
    expect(passcodeHtml).toContain('Mã PIN vừa nhập sai làm Hoàng Nam chú ý');

    const confrontationHtml = renderToStaticMarkup(
      <CaughtGameOverModal
        isOpen
        husbandName="Hoàng Nam"
        maxStrikes={4}
        reason="confrontation"
        onRestart={vi.fn()}
      />,
    );
    expect(confrontationHtml).toContain('Lần đối chất vừa rồi làm Hoàng Nam cảnh giác');
  });

  it('omits level selector button when onBackToLevels is not provided', () => {
    const html = renderToStaticMarkup(
      <CaughtGameOverModal
        isOpen
        maxStrikes={3}
        onRestart={vi.fn()}
      />,
    );

    expect(html).toContain('Chơi lại màn này');
    expect(html).not.toContain('Chọn màn chơi');
  });
});
