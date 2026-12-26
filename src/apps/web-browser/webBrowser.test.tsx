import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  buildBrowserEvidenceItem,
  getRouteDisplayUrl,
  goBackRoute,
  goForwardRoute,
  pushBrowserRoute,
  readAppData,
  searchPages,
  suggestHistoryPages,
  type BrowserNavState,
} from './data';
import { WebBrowserApp, appDefinition } from './WebBrowserApp';
import { BrowserPageView } from './components/BrowserViews';
import { loadCase } from '../../features/case-runtime';
import { husbandFixture } from '../../tests/helpers/husbandFixture';

describe('Safali WebBrowserApp', () => {
  it('exports valid appDefinition branded as Safali with parody Safari SVG iconAsset', () => {
    expect(appDefinition.appId).toBe('web-browser');
    expect(appDefinition.displayName).toBe('Safali');
    expect(appDefinition.iconAsset).toBeDefined();
    expect(typeof appDefinition.iconAsset).toBe('string');
  });

  it('readAppData keeps content, clueRefId, and tabs while tolerating missing tabs and ignoring suspectName', () => {
    const parsed = readAppData({
      history: [
        {
          id: 'hist_026',
          title: 'Váy lụa dáng suông - bảng size',
          url: 'shopoo.local/vay-lua-dang-suong/bang-size',
          content: 'Size S: eo 64cm.',
          time: '12/10/2026 08:52',
          clueRefId: 'CLUE-BROW-05',
          suspectName: 'Hidden Spoiler',
        },
      ],
    });

    expect(parsed.history).toHaveLength(1);
    expect(parsed.history[0]).toEqual({
      id: 'hist_026',
      title: 'Váy lụa dáng suông - bảng size',
      url: 'shopoo.local/vay-lua-dang-suong/bang-size',
      content: 'Size S: eo 64cm.',
      time: '12/10/2026 08:52',
      clueRefId: 'CLUE-BROW-05',
    });
    expect('suspectName' in parsed.history[0]).toBe(false);
    expect(parsed.tabs).toEqual([]);
  });

  it('searchPages matches title, URL, and accented or unaccented content, prioritizes exact URL, and handles empty matches', () => {
    const level1 = readAppData(loadCase('case_01').appsData['web-browser']);
    const pages = [...level1.history, ...level1.tabs];

    const sizeMatches = searchPages(pages, 'size');
    expect(sizeMatches.map(item => item.id)).toEqual(['hist_026']);

    const unaccentedMatches = searchPages(pages, 'vay lua dang suong');
    expect(unaccentedMatches.map(item => item.id)).toEqual(['hist_026']);

    const exactUrlMatches = searchPages(pages, 'https://noidung.local/bai/6/');
    expect(exactUrlMatches).toHaveLength(1);
    expect(exactUrlMatches[0].url).toBe('noidung.local/bai/6');

    const emptyMatches = searchPages(pages, 'khong ton tai 999');
    expect(emptyMatches).toEqual([]);
  });

  it('suggestHistoryPages suggests matching history pages accent-insensitively and prioritizes title/URL over content', () => {
    const level1 = readAppData(loadCase('case_01').appsData['web-browser']);

    const byTitle = suggestHistoryPages(level1.history, 'vay lua');
    expect(byTitle.map(item => item.id)).toEqual(['hist_026']);

    const byDomain = suggestHistoryPages(level1.history, 'noidung.local', 3);
    expect(byDomain).toHaveLength(3);

    expect(suggestHistoryPages(level1.history, 'safali://history')).toEqual([]);
    expect(suggestHistoryPages(level1.history, '   ')).toEqual([]);
  });

  it('buildBrowserEvidenceItem preserves source.clueRefId and source.recordId for hist_026', () => {
    const level1 = readAppData(loadCase('case_01').appsData['web-browser']);
    const targetPage = level1.history.find(item => item.id === 'hist_026')!;
    const item = buildBrowserEvidenceItem(targetPage, 'case_01', husbandFixture.shortName);

    expect(item.source?.caseId).toBe('case_01');
    expect(item.source?.recordId).toBe('hist_026');
    expect(item.source?.clueRefId).toBe('CLUE-BROW-05');
    expect(item.source?.kind).toBe('search');
  });

  it('navigates stack forward and back cleanly across start, history, tabs, and pages', () => {
    const level1 = readAppData(loadCase('case_01').appsData['web-browser']);
    let state: BrowserNavState = { entries: [{ view: 'start' }], index: 0 };
    expect(getRouteDisplayUrl(state.entries[0])).toBe('');

    state = pushBrowserRoute(state, { view: 'tabs' });
    expect(getRouteDisplayUrl(state.entries[state.index])).toBe('safali://tabs');

    state = pushBrowserRoute(state, { view: 'page', page: level1.tabs[0] });
    expect(state.index).toBe(2);

    state = goBackRoute(state);
    expect(state.entries[state.index].view).toBe('tabs');

    state = goForwardRoute(state);
    expect(state.entries[state.index].view).toBe('page');
  });

  it('renders iOS 27 Safali Light Liquid Glass Start Page by default with recent preview and no Nhấn giữ hint', () => {
    const level1 = loadCase('case_01');
    const html = renderToStaticMarkup(createElement(WebBrowserApp, {
      caseData: {
        caseId: level1.caseId,
        husband: husbandFixture,
        levelNumber: 1,
        suspectPool: [],
        lockChallenges: [],
        appsData: level1.appsData,
      },
      onReturnHome: vi.fn(),
      onTagSuspect: vi.fn(),
      unlockedChallenges: new Set<string>(),
    }));

    expect(html).toContain('Safali');
    expect(html).toContain('Trang bắt đầu');
    expect(html).toContain('Truy cập nhanh');
    expect(html).toContain('Gần đây');
    expect(html).toContain('Xem tất cả');
    expect(html).toContain('Thẻ đang mở');
    expect(html).toContain('bg-[#EFF4FB]');
    expect(html).toContain('glass-toast-light');
    expect(html).not.toContain('glass-subtle');
    expect(html).not.toContain('glass-elevated');
    expect(html).toContain('Cách bảo quản bưởi');
    expect(html).not.toContain('Váy lụa dáng suông');
    expect(html).not.toContain('safali://history');
    expect(html).not.toContain('Nhấn giữ');
  });

  it('renders BrowserPageView with WebPageGraphic and structured page fields without a duplicate top URL bar', () => {
    const level1 = readAppData(loadCase('case_01').appsData['web-browser']);
    const dressPage = level1.history.find(item => item.id === 'hist_026')!;
    const dressHtml = renderToStaticMarkup(createElement(BrowserPageView, {
      page: dressPage,
      caseId: 'case_01',
      husbandShortName: husbandFixture.shortName,
      onTriggerEvidence: vi.fn(),
    }));

    expect(dressHtml).toContain('<svg');
    expect(dressHtml).toContain('Váy lụa dáng suông - bảng size');
    expect(dressHtml).toContain('4.9 sao - 128 đánh giá - 389.000đ');
    expect(dressHtml).toContain('Chất liệu');
    expect(dressHtml).toContain('Lụa mềm');
    expect(dressHtml).toContain('<table');
    expect(dressHtml).toContain('64cm');
    expect(dressHtml).toContain('Đánh giá người mua');
    expect(dressHtml).toContain('linh***');
    expect(dressHtml).toContain('1m56 46kg mặc S vừa khít eo, vải mát.');
    expect(dressHtml).toContain('<aside');
    expect(dressHtml).toContain('Chất lụa ít co giãn, ưu tiên chọn theo số đo vòng eo.');
    expect(dressHtml).not.toContain(dressPage.url);
    expect(dressHtml).not.toContain('Bảng chọn size');

    const gridTab = level1.tabs.find(item => item.id === 'tab_001')!;
    const gridHtml = renderToStaticMarkup(createElement(BrowserPageView, {
      page: gridTab,
      caseId: 'case_01',
      husbandShortName: husbandFixture.shortName,
      onTriggerEvidence: vi.fn(),
    }));
    expect(gridHtml).toContain('Ghi chú nhanh');
    expect(gridHtml).toContain('repeat(auto-fit, minmax(160px, 1fr))');
    expect(gridHtml).not.toContain(gridTab.url);
  });
});
