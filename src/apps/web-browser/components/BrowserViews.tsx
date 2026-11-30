import React from 'react';
import {
  IoBookOutline,
  IoCompassOutline,
  IoCopyOutline,
  IoGlobeOutline,
  IoSearchOutline,
  IoShieldCheckmarkOutline,
} from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import webBrowserIcon from '../assets/web-browser-icon.svg';
import { buildBrowserEvidenceItem, splitParagraphs, type BrowserRoute, type WebPage } from '../data';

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
            className="glass-subtle p-3.5 rounded-[20px] hover:brightness-110 cursor-pointer transition-all space-y-1 min-h-[56px]"
          >
            <div className="flex items-center gap-2">
              <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <h4 className="font-semibold text-ios-subheadline text-[var(--ios-label-dark-primary)] truncate">
                {page.title}
              </h4>
            </div>
            <p className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] font-sans truncate">
              {page.url}
            </p>
            {page.time && (
              <span className="text-ios-caption-2 text-[var(--ios-label-dark-tertiary)] font-sans tabular-nums block">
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
    return (
      <div className="relative flex flex-col h-full w-full bg-[#0B1329] text-[var(--ios-label-dark-primary)] overflow-hidden">
        {/* Ambient iOS 27 atmospheric background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(56,189,248,0.28),transparent_48%),radial-gradient(circle_at_84%_28%,rgba(59,130,246,0.22),transparent_52%),radial-gradient(circle_at_50%_88%,rgba(14,165,233,0.18),transparent_55%)]"
        />

        <main className="relative z-10 flex-1 overflow-y-auto px-4 pt-6 pb-28 space-y-6">
          <header className="flex items-center gap-3.5 pt-2">
            <img
              src={webBrowserIcon}
              alt=""
              aria-hidden="true"
              className="w-12 h-12 rounded-[14px] shadow-lg shrink-0"
            />
            <div>
              <h1 className="text-ios-large-title text-[var(--ios-label-dark-primary)] tracking-tight">
                {brandName}
              </h1>
              <p className="text-ios-footnote text-[var(--ios-label-dark-secondary)]">
                Trang bắt đầu
              </p>
            </div>
          </header>

          <section aria-labelledby="safali-quick-access" className="space-y-2.5">
            <h2 id="safali-quick-access" className="text-ios-headline text-[var(--ios-label-dark-primary)] px-1">
              Truy cập nhanh
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenHistory}
                className="glass-subtle min-h-[84px] p-3.5 rounded-[24px] flex flex-col items-start justify-between text-left hover:brightness-110 active:scale-[0.98] transition-all"
              >
                <div className="w-9 h-9 rounded-full bg-[#007AFF]/25 border border-white/20 flex items-center justify-center text-[#38BDF8]">
                  <IoBookOutline aria-hidden="true" className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-ios-subheadline font-semibold text-[var(--ios-label-dark-primary)]">
                    Lịch sử
                  </p>
                  <p className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] tabular-nums">
                    {history.length} trang đã xem
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenTabs}
                className="glass-subtle min-h-[84px] p-3.5 rounded-[24px] flex flex-col items-start justify-between text-left hover:brightness-110 active:scale-[0.98] transition-all"
              >
                <div className="w-9 h-9 rounded-full bg-[#007AFF]/25 border border-white/20 flex items-center justify-center text-[#38BDF8]">
                  <IoCopyOutline aria-hidden="true" className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-ios-subheadline font-semibold text-[var(--ios-label-dark-primary)]">
                    Thẻ đang mở
                  </p>
                  <p className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] tabular-nums">
                    {tabs.length} thẻ
                  </p>
                </div>
              </button>
            </div>
          </section>

          <section aria-labelledby="safali-open-tabs-home" className="space-y-2.5">
            <h2 id="safali-open-tabs-home" className="text-ios-headline text-[var(--ios-label-dark-primary)] px-1">
              Thẻ đang mở
            </h2>
            {tabs.length === 0 ? (
              <div className="glass-subtle p-4 rounded-[22px] text-ios-subheadline text-[var(--ios-label-dark-secondary)]">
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
                      className="glass-subtle h-36 p-3 rounded-[22px] hover:brightness-110 cursor-pointer flex flex-col justify-between transition-all"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#38BDF8] shrink-0" />
                          <h3 className="font-semibold text-ios-footnote text-[var(--ios-label-dark-primary)] line-clamp-2">
                            {tab.title}
                          </h3>
                        </div>
                        <p className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] line-clamp-2 leading-snug">
                          {tab.content}
                        </p>
                      </div>
                      <p className="text-ios-caption-2 text-[var(--ios-label-dark-tertiary)] font-sans truncate pt-1 border-t border-white/10">
                        {tab.url}
                      </p>
                    </div>
                  </StoryEvidenceTarget>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="safali-privacy-report" className="space-y-2">
            <h2 id="safali-privacy-report" className="text-ios-headline text-[var(--ios-label-dark-primary)] px-1">
              Báo cáo quyền riêng tư
            </h2>
            <div className="glass-subtle p-4 rounded-[22px] flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                <IoShieldCheckmarkOutline aria-hidden="true" className="w-5 h-5" />
              </div>
              <p className="text-ios-footnote text-[var(--ios-label-dark-secondary)] leading-snug">
                {brandName} chặn trình theo dõi tự động. Mọi dữ liệu lịch sử chỉ lưu cục bộ trên máy.
              </p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (route.view === 'tabs') {
    return (
      <div className="relative flex flex-col h-full w-full bg-[#0B1329] text-[var(--ios-label-dark-primary)] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(56,189,248,0.22),transparent_50%)]"
        />
        <header className="glass-elevated relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
          <div className="flex items-center gap-2">
            <IoCopyOutline aria-hidden="true" className="w-5 h-5 text-[#38BDF8]" />
            <h1 className="text-ios-headline font-bold text-[var(--ios-label-dark-primary)] tabular-nums">
              Thẻ đang mở ({tabs.length})
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)]">{brandName}</span>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
          {tabs.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-dark-secondary)]">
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
                    className="glass-subtle h-40 p-3 rounded-[22px] hover:brightness-110 cursor-pointer flex flex-col justify-between transition-all"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#38BDF8] shrink-0" />
                        <h4 className="font-semibold text-ios-footnote text-[var(--ios-label-dark-primary)] line-clamp-2">
                          {tab.title}
                        </h4>
                      </div>
                      <p className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] line-clamp-3 leading-snug">
                        {tab.content}
                      </p>
                    </div>
                    <p className="text-ios-caption-2 text-[var(--ios-label-dark-tertiary)] font-sans truncate pt-1 border-t border-white/10">
                      {tab.url}
                    </p>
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
      <div className="relative flex flex-col h-full w-full bg-[#0B1329] text-[var(--ios-label-dark-primary)] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(56,189,248,0.22),transparent_50%)]"
        />
        <header className="glass-elevated relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <IoSearchOutline aria-hidden="true" className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <h1 className="text-ios-subheadline font-semibold text-[var(--ios-label-dark-primary)] truncate">
              Kết quả cho &quot;{route.query}&quot;
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[var(--ios-label-dark-secondary)] tabular-nums shrink-0">
            {route.matches.length}
          </span>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
          {route.matches.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-dark-secondary)]">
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
    <div className="relative flex flex-col h-full w-full bg-[#0B1329] text-[var(--ios-label-dark-primary)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(56,189,248,0.22),transparent_50%)]"
      />
      <header className="glass-elevated relative z-10 flex items-center justify-between px-4 h-12 border-x-0 border-t-0 shrink-0">
        <div className="flex items-center gap-2">
          <IoCompassOutline aria-hidden="true" className="w-5 h-5 text-[#38BDF8]" />
          <h1 className="text-ios-headline font-bold tracking-tight text-[var(--ios-label-dark-primary)]">
            {brandName}
          </h1>
        </div>
        <span className="text-ios-caption-1 font-semibold text-[var(--ios-label-dark-secondary)] tabular-nums">
          Lịch sử ({history.length})
        </span>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto p-3 pb-24">
        {history.length === 0 ? (
          <div className="p-8 text-center text-ios-subheadline text-[var(--ios-label-dark-secondary)]">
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
  return (
    <div className="flex flex-col h-full w-full bg-white text-[var(--ios-label-primary)]">
      <header className="glass-toast-light flex items-center gap-2 px-4 h-11 border-x-0 border-t-0 shrink-0">
        <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
        <span className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans truncate">
          {page.url}
        </span>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <StoryEvidenceTarget
          item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
          onTriggerEvidence={onTriggerEvidence}
        >
          <article className="space-y-3 rounded-2xl p-1">
            <header className="space-y-1 border-b border-[var(--ios-label-quaternary)] pb-3">
              <h2 className="text-ios-title-3 font-bold text-[var(--ios-label-primary)] leading-snug">
                {page.title}
              </h2>
              {page.time && (
                <p className="text-ios-caption-1 text-[var(--ios-label-secondary)] font-sans tabular-nums">
                  {page.time}
                </p>
              )}
            </header>

            <div className="space-y-3 text-ios-body text-[var(--ios-label-primary)] leading-relaxed">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
              ) : (
                <p className="text-[var(--ios-label-secondary)]">Trang không có nội dung văn bản.</p>
              )}
            </div>
          </article>
        </StoryEvidenceTarget>
      </main>
    </div>
  );
};
