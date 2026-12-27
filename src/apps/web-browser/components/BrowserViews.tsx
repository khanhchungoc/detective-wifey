import React from 'react';
import {
  IoBookmarkOutline,
  IoBulbOutline,
  IoChatbubbleEllipsesOutline,
  IoChevronForward,
  IoCompass,
  IoCompassOutline,
  IoCopyOutline,
  IoGlassesOutline,
  IoGlobeOutline,
  IoSearchOutline,
  IoShieldCheckmarkOutline,
  IoStar,
  IoTimeOutline,
} from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { buildBrowserEvidenceItem, splitParagraphs, type BrowserRoute, type WebPage } from '../data';
import { WebPageGraphic } from './WebPageGraphic';

const LIGHT_GLASS_CARD =
  'bg-white/75 backdrop-blur-2xl border border-white/90 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.95),0_6px_20px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.04)]';

const AMBIENT_BACKDROP = (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_14%_10%,rgba(147,197,253,0.42),transparent_48%),radial-gradient(circle_at_86%_20%,rgba(196,181,253,0.30),transparent_46%),radial-gradient(circle_at_48%_84%,rgba(186,230,253,0.36),transparent_54%)]"
  />
);

interface PageCardListProps {
  pages: readonly WebPage[];
  caseId: string;
  husbandShortName: string;
  onOpenPage: (page: WebPage) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

const PageCardList: React.FC<PageCardListProps> = ({
  pages,
  caseId,
  husbandShortName,
  onOpenPage,
  onTriggerEvidence,
}) => (
  <ul className="space-y-2.5">
    {pages.map((page) => (
      <li key={page.id}>
        <StoryEvidenceTarget
          item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
          onTriggerEvidence={onTriggerEvidence}
        >
          <div
            onClick={() => onOpenPage(page)}
            className={`${LIGHT_GLASS_CARD} p-3.5 rounded-[20px] hover:bg-white/90 cursor-pointer transition-all space-y-1 min-h-[56px]`}
          >
            <div className="flex items-center gap-2">
              <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
              <h4 className="text-ios-subheadline text-[var(--ios-label-primary)] truncate">
                {page.title}
              </h4>
            </div>
            <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans truncate">
              {page.url}
            </p>
            {page.time && (
              <span className="text-ios-caption-2 text-[var(--ios-label-tertiary)] font-sans tabular-nums block">
                {page.time}
              </span>
            )}
          </div>
        </StoryEvidenceTarget>
      </li>
    ))}
  </ul>
);

interface BrowserBaseViewProps {
  route: Exclude<BrowserRoute, { view: 'page' }>;
  brandName: string;
  history: readonly WebPage[];
  tabs: readonly WebPage[];
  caseId: string;
  husbandShortName: string;
  onOpenStart: () => void;
  onOpenHistory: () => void;
  onOpenTabs: () => void;
  onOpenPage: (page: WebPage) => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const BrowserBaseView: React.FC<BrowserBaseViewProps> = ({
  route,
  brandName,
  history,
  tabs,
  caseId,
  husbandShortName,
  onOpenHistory,
  onOpenTabs,
  onOpenPage,
  onTriggerEvidence,
}) => {
  if (route.view === 'start') {
    const recentHistory = history.slice(0, 5);

    return (
      <div className="relative flex flex-col h-full w-full bg-[#EFF4FB] text-[var(--ios-label-primary)] overflow-hidden">
        {AMBIENT_BACKDROP}

        <main className="relative z-10 flex-1 overflow-y-auto px-4 pt-3 pb-28 space-y-5">
          {/* Clean iOS 27 Start Page Header */}
          <header className="flex items-center justify-between gap-3 pt-1">
            <h1 className="text-ios-large-title text-[var(--ios-label-primary)]">
              Trang bắt đầu
            </h1>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/75 backdrop-blur-xl border border-white/90 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.95),0_2px_8px_rgba(15,23,42,0.06)] shrink-0">
              <IoCompass aria-hidden="true" className="w-4 h-4 text-[#007AFF]" />
              <span className="text-ios-caption-1 text-[var(--ios-label-secondary)]">
                {brandName}
              </span>
            </div>
          </header>

          {/* Compact 4-Column Quick Access / Favorites Squircle Grid */}
          <section aria-labelledby="safali-quick-access" className="space-y-2.5">
            <h2 id="safali-quick-access" className="text-ios-headline text-[var(--ios-label-primary)] px-0.5">
              Truy cập nhanh
            </h2>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={onOpenHistory}
                className="min-h-[84px] min-w-[44px] py-1 rounded-2xl flex flex-col items-center justify-start gap-1.5 active:scale-95 transition-transform"
              >
                <div className={`${LIGHT_GLASS_CARD} relative w-14 h-14 rounded-[18px] flex items-center justify-center text-[#007AFF]`}>
                  <IoTimeOutline aria-hidden="true" className="w-6 h-6" />
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#007AFF] text-white text-ios-caption-2 tabular-nums flex items-center justify-center shadow-sm border border-white/85">
                    {history.length}
                  </span>
                </div>
                <span className="text-ios-caption-1 text-[var(--ios-label-primary)] text-center leading-tight">
                  Lịch sử
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenTabs}
                className="min-h-[84px] min-w-[44px] py-1 rounded-2xl flex flex-col items-center justify-start gap-1.5 active:scale-95 transition-transform"
              >
                <div className={`${LIGHT_GLASS_CARD} relative w-14 h-14 rounded-[18px] flex items-center justify-center text-[#0284C7]`}>
                  <IoCopyOutline aria-hidden="true" className="w-6 h-6" />
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#0284C7] text-white text-ios-caption-2 tabular-nums flex items-center justify-center shadow-sm border border-white/85">
                    {tabs.length}
                  </span>
                </div>
                <span className="text-ios-caption-1 text-[var(--ios-label-primary)] text-center leading-tight">
                  Thẻ đang mở
                </span>
              </button>

              <button
                type="button"
                disabled
                className="min-h-[84px] min-w-[44px] py-1 rounded-2xl flex flex-col items-center justify-start gap-1.5 opacity-55 cursor-not-allowed"
              >
                <div className="w-14 h-14 rounded-[18px] bg-white/45 backdrop-blur-lg border border-white/70 flex items-center justify-center text-[var(--ios-label-tertiary)]">
                  <IoBookmarkOutline aria-hidden="true" className="w-6 h-6" />
                </div>
                <span className="text-ios-caption-1 text-[var(--ios-label-tertiary)] text-center leading-tight">
                  Dấu trang
                </span>
              </button>

              <button
                type="button"
                disabled
                className="min-h-[84px] min-w-[44px] py-1 rounded-2xl flex flex-col items-center justify-start gap-1.5 opacity-55 cursor-not-allowed"
              >
                <div className="w-14 h-14 rounded-[18px] bg-white/45 backdrop-blur-lg border border-white/70 flex items-center justify-center text-[var(--ios-label-tertiary)]">
                  <IoGlassesOutline aria-hidden="true" className="w-6 h-6" />
                </div>
                <span className="text-ios-caption-1 text-[var(--ios-label-tertiary)] text-center leading-tight">
                  Danh sách đọc
                </span>
              </button>
            </div>
          </section>

          {/* Recent History Grouped Glass Card */}
          <section aria-labelledby="safali-recent-history" className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 id="safali-recent-history" className="text-ios-headline text-[var(--ios-label-primary)]">
                Gần đây
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="touch-target-min px-2 inline-flex items-center gap-0.5 rounded-full text-ios-subheadline text-[#007AFF] hover:bg-sky-500/10 active:opacity-70 transition-all"
                >
                  <span>Xem tất cả</span>
                  <IoChevronForward aria-hidden="true" className="w-4 h-4" />
                </button>
              )}
            </div>

            {recentHistory.length === 0 ? (
              <div className={`${LIGHT_GLASS_CARD} p-4 rounded-[22px] text-ios-subheadline text-[var(--ios-label-secondary)]`}>
                Chưa có lịch sử duyệt web.
              </div>
            ) : (
              <ul className={`${LIGHT_GLASS_CARD} rounded-[22px] divide-y divide-slate-900/[0.08] overflow-hidden`}>
                {recentHistory.map((page) => (
                  <li key={page.id}>
                    <StoryEvidenceTarget
                      item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
                      onTriggerEvidence={onTriggerEvidence}
                    >
                      <div
                        onClick={() => onOpenPage(page)}
                        className="px-3.5 py-2.5 min-h-[54px] flex items-center gap-3 hover:bg-white/60 active:bg-slate-900/5 cursor-pointer transition-colors"
                      >
                        <div className="w-8 h-8 rounded-[10px] bg-sky-500/10 border border-sky-500/15 flex items-center justify-center text-[#0284C7] shrink-0">
                          <IoGlobeOutline aria-hidden="true" className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-ios-subheadline text-[var(--ios-label-primary)] truncate">
                            {page.title}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans truncate">
                              {page.url}
                            </p>
                            {page.time && (
                              <span className="text-ios-caption-2 text-[var(--ios-label-tertiary)] font-sans tabular-nums shrink-0">
                                {page.time}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </StoryEvidenceTarget>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Open Tabs 2-Column Glass Preview Cards */}
          <section aria-labelledby="safali-open-tabs-home" className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 id="safali-open-tabs-home" className="text-ios-headline text-[var(--ios-label-primary)]">
                Thẻ đang mở
              </h2>
              {tabs.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenTabs}
                  className="touch-target-min px-2 inline-flex items-center gap-0.5 rounded-full text-ios-subheadline text-[#007AFF] hover:bg-sky-500/10 active:opacity-70 transition-all"
                >
                  <span>Xem tất cả</span>
                  <IoChevronForward aria-hidden="true" className="w-4 h-4" />
                </button>
              )}
            </div>

            {tabs.length === 0 ? (
              <div className={`${LIGHT_GLASS_CARD} p-4 rounded-[22px] text-ios-subheadline text-[var(--ios-label-secondary)]`}>
                Chưa có thẻ nào đang mở. Gõ từ khóa bên dưới hoặc mở Lịch sử.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {tabs.map((tab) => (
                  <StoryEvidenceTarget
                    key={tab.id}
                    item={buildBrowserEvidenceItem(tab, caseId, husbandShortName)}
                    onTriggerEvidence={onTriggerEvidence}
                  >
                    <div
                      onClick={() => onOpenPage(tab)}
                      className={`${LIGHT_GLASS_CARD} h-36 p-3 rounded-[22px] hover:bg-white/90 cursor-pointer flex flex-col justify-between transition-all`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-start gap-1.5">
                          <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                          <h3 className="text-ios-footnote text-[var(--ios-label-primary)] line-clamp-2">
                            {tab.title}
                          </h3>
                        </div>
                        <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] line-clamp-2 leading-snug">
                          {tab.content}
                        </p>
                      </div>
                      <div className="pt-1">
                        <span className="inline-block max-w-full px-2 py-0.5 rounded-full bg-slate-900/[0.05] text-ios-caption-2 text-[var(--ios-label-secondary)] font-sans truncate">
                          {tab.url}
                        </span>
                      </div>
                    </div>
                  </StoryEvidenceTarget>
                ))}
              </div>
            )}
          </section>

          {/* Compact Single-Line Privacy Report Pill */}
          <section aria-label="Báo cáo quyền riêng tư" className="pt-0.5">
            <div className="bg-white/65 backdrop-blur-xl border border-white/85 rounded-full px-3.5 py-2.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.95),0_2px_10px_rgba(15,23,42,0.04)] flex items-center justify-center gap-2">
              <IoShieldCheckmarkOutline aria-hidden="true" className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] truncate">
                {brandName} đã chặn trình theo dõi - Dữ liệu lưu cục bộ
              </p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (route.view === 'tabs') {
    return (
      <div className="relative flex flex-col h-full w-full bg-[#EFF4FB] text-[var(--ios-label-primary)] overflow-hidden">
        {AMBIENT_BACKDROP}
        <header className="glass-toast-light relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
          <div className="flex items-center gap-2">
            <IoCopyOutline aria-hidden="true" className="w-5 h-5 text-[#0284C7]" />
            <h1 className="text-ios-headline text-[var(--ios-label-primary)] tabular-nums">
              Thẻ đang mở ({tabs.length})
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[var(--ios-label-secondary)]">{brandName}</span>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
          {tabs.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-secondary)]">
              Không có thẻ đang mở.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {tabs.map((tab) => (
                <StoryEvidenceTarget
                  key={tab.id}
                  item={buildBrowserEvidenceItem(tab, caseId, husbandShortName)}
                  onTriggerEvidence={onTriggerEvidence}
                >
                  <div
                    onClick={() => onOpenPage(tab)}
                    className={`${LIGHT_GLASS_CARD} h-40 p-3 rounded-[22px] hover:bg-white/90 cursor-pointer flex flex-col justify-between transition-all`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-start gap-1.5">
                        <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                        <h4 className="text-ios-footnote text-[var(--ios-label-primary)] line-clamp-2">
                          {tab.title}
                        </h4>
                      </div>
                      <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] line-clamp-3 leading-snug">
                        {tab.content}
                      </p>
                    </div>
                    <div className="pt-1">
                      <span className="inline-block max-w-full px-2 py-0.5 rounded-full bg-slate-900/[0.05] text-ios-caption-2 text-[var(--ios-label-secondary)] font-sans truncate">
                        {tab.url}
                      </span>
                    </div>
                  </div>
                </StoryEvidenceTarget>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  if (route.view === 'results') {
    return (
      <div className="relative flex flex-col h-full w-full bg-[#EFF4FB] text-[var(--ios-label-primary)] overflow-hidden">
        {AMBIENT_BACKDROP}
        <header className="glass-toast-light relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <IoSearchOutline aria-hidden="true" className="w-4 h-4 text-[#007AFF] shrink-0" />
            <h1 className="text-ios-headline text-[var(--ios-label-primary)] truncate">
              Kết quả cho &quot;{route.query}&quot;
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[var(--ios-label-secondary)] tabular-nums shrink-0">
            {route.matches.length}
          </span>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
          {route.matches.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-secondary)]">
              Không tìm thấy trang
            </div>
          ) : (
            <PageCardList
              pages={route.matches}
              caseId={caseId}
              husbandShortName={husbandShortName}
              onOpenPage={onOpenPage}
              onTriggerEvidence={onTriggerEvidence}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col h-full w-full bg-[#EFF4FB] text-[var(--ios-label-primary)] overflow-hidden">
      {AMBIENT_BACKDROP}
      <header className="glass-toast-light relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
        <div className="flex items-center gap-2">
          <IoCompassOutline aria-hidden="true" className="w-5 h-5 text-[#007AFF]" />
          <h1 className="text-ios-headline text-[var(--ios-label-primary)]">
            {brandName}
          </h1>
        </div>
        <span className="text-ios-caption-1 text-[var(--ios-label-secondary)] tabular-nums">
          Lịch sử ({history.length})
        </span>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
        {history.length === 0 ? (
          <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-secondary)]">
            Không có lịch sử tìm kiếm.
          </div>
        ) : (
          <PageCardList
            pages={history}
            caseId={caseId}
            husbandShortName={husbandShortName}
            onOpenPage={onOpenPage}
            onTriggerEvidence={onTriggerEvidence}
          />
        )}
      </main>
    </div>
  );
};

interface BrowserPageViewProps {
  page: WebPage;
  caseId: string;
  husbandShortName: string;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

export const BrowserPageView: React.FC<BrowserPageViewProps> = ({
  page,
  caseId,
  husbandShortName,
  onTriggerEvidence,
}) => {
  const paragraphs = splitParagraphs(page.content);
  const isShopoo = page.url.toLowerCase().includes('shopoo.local');
  const accentTextClass = isShopoo ? 'text-[#EE4D2D]' : 'text-[#0284C7]';
  const tableHeaderClass = isShopoo
    ? 'bg-[#FFF3EE] border-b border-[#EE4D2D]/15'
    : 'bg-sky-50/80 border-b border-slate-200';
  const stepBadgeClass = isShopoo
    ? 'bg-[#EE4D2D]/15 text-[#EE4D2D]'
    : 'bg-sky-500/15 text-[#0284C7]';
  const noteBoxClass = isShopoo
    ? 'bg-[#FFF7F5] border-[#EE4D2D]/20'
    : 'bg-sky-50/70 border-sky-200/70';

  return (
    <div className="flex flex-col h-full w-full bg-white text-[var(--ios-label-primary)]">
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <StoryEvidenceTarget
          item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
          onTriggerEvidence={onTriggerEvidence}
        >
          <article className="space-y-4 rounded-2xl p-1">
            {page.illustration && <WebPageGraphic type={page.illustration} />}

            <header className="space-y-1.5 border-b border-[var(--ios-label-quaternary)] pb-3">
              <h2 className="text-ios-title-3 text-[var(--ios-label-primary)]">
                {page.title}
              </h2>
              {page.subtitle && (
                <p className={`text-ios-footnote ${accentTextClass}`}>
                  {page.subtitle}
                </p>
              )}
              {page.time && (
                <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans tabular-nums">
                  {page.time}
                </p>
              )}
            </header>

            {page.highlights && page.highlights.length > 0 && (
              <div
                className={`grid gap-2 ${
                  page.highlights.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                {page.highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-0.5 min-w-0"
                  >
                    <p className="text-ios-caption-2 text-[var(--ios-label-tertiary)] truncate">
                      {item.label}
                    </p>
                    <p className="text-ios-subheadline text-[var(--ios-label-primary)] tabular-nums truncate">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5 text-ios-body text-[var(--ios-label-primary)] leading-relaxed">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
              ) : (
                <p className="text-[var(--ios-label-secondary)]">Trang không có nội dung văn bản.</p>
              )}
            </div>

            {page.table && (page.table.headers.length > 0 || page.table.rows.length > 0) && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full border-collapse text-left tabular-nums">
                  {page.table.headers.length > 0 && (
                    <thead>
                      <tr className={tableHeaderClass}>
                        {page.table.headers.map((header, idx) => (
                          <th
                            key={idx}
                            scope="col"
                            className="px-2.5 py-2 text-ios-caption-1 text-[var(--ios-label-secondary)] whitespace-nowrap"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody className="divide-y divide-slate-100">
                    {page.table.rows.map((row, rowIdx) => (
                      <tr
                        key={rowIdx}
                        className={rowIdx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}
                      >
                        {row.map((cell, cellIdx) => (
                          <td
                            key={cellIdx}
                            className={`px-2.5 py-2 text-ios-footnote ${
                              cellIdx === 0
                                ? 'text-[var(--ios-label-primary)]'
                                : 'text-[var(--ios-label-secondary)]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {page.sections && page.sections.length > 0 && (
              <div className="space-y-3">
                {page.sections.map((section, idx) => (
                  <section key={idx} className="space-y-2">
                    {section.heading && (
                      <h3 className="text-ios-headline text-[var(--ios-label-primary)]">
                        {section.heading}
                      </h3>
                    )}
                    {section.body && (
                      <p className="text-ios-subheadline text-[var(--ios-label-secondary)] leading-relaxed">
                        {section.body}
                      </p>
                    )}
                    {section.items && section.items.length > 0 && (
                      <ol className="space-y-2">
                        {section.items.map((item, itemIdx) => (
                          <li
                            key={itemIdx}
                            className="flex items-start gap-2.5 text-ios-subheadline text-[var(--ios-label-primary)]"
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-ios-caption-2 tabular-nums ${stepBadgeClass}`}
                            >
                              {itemIdx + 1}
                            </span>
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                ))}
              </div>
            )}

            {page.reviews && page.reviews.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <IoChatbubbleEllipsesOutline aria-hidden="true" className={`w-4 h-4 ${accentTextClass}`} />
                  <h3 className="text-ios-headline text-[var(--ios-label-primary)]">
                    {isShopoo ? 'Đánh giá người mua' : 'Bình luận'}
                  </h3>
                </div>
                <div className="space-y-2">
                  {page.reviews.map((review, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-50/90 border border-slate-200/80 px-3 py-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-ios-caption-1 text-[var(--ios-label-primary)]">
                          {review.author}
                        </span>
                        {isShopoo && (
                          <span aria-hidden="true" className="inline-flex items-center gap-0.5 text-[#F59E0B]">
                            <IoStar className="w-3 h-3" />
                            <IoStar className="w-3 h-3" />
                            <IoStar className="w-3 h-3" />
                            <IoStar className="w-3 h-3" />
                            <IoStar className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-ios-footnote text-[var(--ios-label-secondary)] leading-snug">
                        {review.text}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {page.note && (
              <aside className={`rounded-xl border px-3 py-2.5 flex items-start gap-2 text-ios-footnote ${noteBoxClass}`}>
                <IoBulbOutline aria-hidden="true" className={`w-4 h-4 shrink-0 mt-0.5 ${accentTextClass}`} />
                <p className="text-[var(--ios-label-secondary)] leading-snug">{page.note}</p>
              </aside>
            )}
          </article>
        </StoryEvidenceTarget>
      </main>
    </div>
  );
};
