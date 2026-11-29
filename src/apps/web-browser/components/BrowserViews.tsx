import React from 'react';
import { IoCompassOutline, IoCopyOutline, IoGlobeOutline, IoSearchOutline } from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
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
  <>
    {pages.map((page) => (
      <StoryEvidenceTarget
        key={page.id}
        item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
        onTriggerEvidence={onTriggerEvidence}
      >
        <div
          onClick={() => onOpenPage(page)}
          className="p-3.5 bg-white rounded-2xl shadow-sm border border-slate-200/70 hover:bg-slate-50 cursor-pointer transition-colors space-y-1 min-h-[56px]"
        >
          <div className="flex items-center gap-2">
            <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
            <h4 className="font-semibold text-ios-subheadline text-[#111827] truncate">{page.title}</h4>
          </div>
          <p className="text-ios-caption-1 text-[#64748B] font-sans truncate">{page.url}</p>
          {page.time && (
            <span className="text-ios-caption-2 text-[#64748B] font-sans tabular-nums block">{page.time}</span>
          )}
        </div>
      </StoryEvidenceTarget>
    ))}
  </>
);

interface BrowserBaseViewProps {
  route: Exclude<BrowserRoute, { view: 'page' }>;
  brandName: string;
  history: readonly WebPage[];
  tabs: readonly WebPage[];
  caseId: string;
  husbandShortName: string;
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
  onOpenPage,
  onTriggerEvidence,
}) => {
  if (route.view === 'tabs') {
    return (
      <div className="flex flex-col h-full w-full bg-[#F2F2F7]">
        <header className="flex items-center justify-between px-4 h-12 bg-white/85 backdrop-blur-md border-b border-slate-200/80 shrink-0">
          <div className="flex items-center gap-2">
            <IoCopyOutline aria-hidden="true" className="w-5 h-5 text-[#0284C7]" />
            <h1 className="text-ios-headline font-bold text-[#111827] tabular-nums">
              Thẻ đang mở ({tabs.length})
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[#64748B]">{brandName}</span>
        </header>

        <main className="flex-1 overflow-y-auto p-3 pb-24">
          {tabs.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[#64748B]">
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
                    className="h-40 p-3 bg-white rounded-2xl shadow-sm border border-slate-200/80 hover:bg-slate-50 cursor-pointer flex flex-col justify-between transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
                        <h4 className="font-semibold text-ios-footnote text-[#111827] line-clamp-2">{tab.title}</h4>
                      </div>
                      <p className="text-ios-caption-1 text-[#64748B] line-clamp-3 leading-snug">
                        {tab.content}
                      </p>
                    </div>
                    <p className="text-ios-caption-2 text-[#64748B] font-sans truncate pt-1 border-t border-slate-100">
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
      <div className="flex flex-col h-full w-full bg-[#F2F2F7]">
        <header className="flex items-center justify-between px-4 h-12 bg-white/85 backdrop-blur-md border-b border-slate-200/80 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <IoSearchOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
            <h1 className="text-ios-subheadline font-semibold text-[#111827] truncate">
              Kết quả cho &quot;{route.query}&quot;
            </h1>
          </div>
          <span className="text-ios-caption-1 text-[#64748B] tabular-nums shrink-0">
            {route.matches.length}
          </span>
        </header>

        <main className="flex-1 overflow-y-auto p-3 space-y-2 pb-24">
          {route.matches.length === 0 ? (
            <div className="p-8 text-center text-ios-subheadline text-[#64748B]">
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
    <div className="flex flex-col h-full w-full bg-[#F2F2F7]">
      <header className="flex items-center justify-between px-4 h-12 bg-white/85 backdrop-blur-md border-b border-slate-200/80 shrink-0">
        <div className="flex items-center gap-2">
          <IoCompassOutline aria-hidden="true" className="w-5 h-5 text-[#0284C7]" />
          <h1 className="text-ios-headline font-bold tracking-tight text-[#111827]">{brandName}</h1>
        </div>
        <span className="text-ios-caption-1 font-semibold text-[#64748B] tabular-nums">
          Lịch sử ({history.length})
        </span>
      </header>

      <main className="flex-1 overflow-y-auto p-3 space-y-2 pb-24">
        {history.length === 0 ? (
          <div className="p-8 text-center text-ios-subheadline text-[#64748B]">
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
    <div className="flex flex-col h-full w-full bg-white text-[#111827]">
      <header className="flex items-center gap-2 px-4 h-11 bg-slate-50/95 border-b border-slate-200/80 shrink-0">
        <IoGlobeOutline aria-hidden="true" className="w-4 h-4 text-[#0284C7] shrink-0" />
        <span className="text-ios-caption-1 text-[#64748B] font-sans truncate">{page.url}</span>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <StoryEvidenceTarget
          item={buildBrowserEvidenceItem(page, caseId, husbandShortName)}
          onTriggerEvidence={onTriggerEvidence}
        >
          <article className="space-y-3 rounded-2xl p-1">
            <header className="space-y-1 border-b border-slate-100 pb-3">
              <h2 className="text-ios-title-3 font-bold text-[#111827] leading-snug">{page.title}</h2>
              {page.time && (
                <p className="text-ios-caption-1 text-[#64748B] font-sans tabular-nums">{page.time}</p>
              )}
            </header>

            <div className="space-y-3 text-ios-body text-[#1F2937] leading-relaxed">
              {paragraphs.length > 0 ? (
                paragraphs.map((paragraph, idx) => <p key={idx}>{paragraph}</p>)
              ) : (
                <p className="text-[#64748B]">Trang không có nội dung văn bản.</p>
              )}
            </div>
          </article>
        </StoryEvidenceTarget>
      </main>
    </div>
  );
};
