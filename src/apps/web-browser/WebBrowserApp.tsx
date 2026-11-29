import React, { useCallback, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { IoCompass } from 'react-icons/io5';
import { getAppBrand } from '../../shared/branding';
import type { AppDefinition, VirtualAppProps } from '../../shared/contracts/app-contracts';
import { useSwipeBack } from '../../shared/gestures/useSwipeBack';
import { useMotionState } from '../../shared/motion/useMotionState';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import { UniversalEvidenceModal, type UniversalEvidenceItem } from '../../features/investigation';
import webBrowserIcon from './assets/web-browser-icon.svg';
import { BrowserToolbar } from './components/BrowserToolbar';
import { BrowserBaseView, BrowserPageView } from './components/BrowserViews';
import {
  dedupePagesByUrl,
  getRouteDisplayUrl,
  goBackRoute,
  goForwardRoute,
  pushBrowserRoute,
  readAppData,
  searchPages,
  type BrowserNavState,
  type BrowserRoute,
} from './data';

const BRAND = getAppBrand('web-browser');

export const WebBrowserApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
  onReturnHome,
}) => {
  const browserData = useMemo(
    () => readAppData(caseData.appsData?.['web-browser'] || {}),
    [caseData.appsData],
  );
  const allSearchablePages = useMemo(
    () => dedupePagesByUrl([...browserData.history, ...browserData.tabs]),
    [browserData.history, browserData.tabs],
  );

  const [nav, setNav] = useState<BrowserNavState>({
    entries: [{ view: 'history' }],
    index: 0,
  });
  const [addressDraft, setAddressDraft] = useState<string>(() => getRouteDisplayUrl({ view: 'history' }));
  const [menuOpen, setMenuOpen] = useState(false);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');

  const currentRoute = nav.entries[nav.index] ?? { view: 'history' };

  const baseRoute = useMemo<Exclude<BrowserRoute, { view: 'page' }>>(() => {
    for (let i = nav.index; i >= 0; i -= 1) {
      const entry = nav.entries[i];
      if (entry && entry.view !== 'page') {
        return entry;
      }
    }
    return { view: 'history' };
  }, [nav.entries, nav.index]);

  const navigateTo = useCallback((route: BrowserRoute) => {
    setNav(prev => pushBrowserRoute(prev, route));
    setAddressDraft(getRouteDisplayUrl(route));
    setMenuOpen(false);
  }, []);

  const handleGoBack = useCallback(() => {
    setMenuOpen(false);
    if (nav.index <= 0) {
      onReturnHome();
      return;
    }
    setNav(prev => {
      const next = goBackRoute(prev);
      const nextRoute = next.entries[next.index];
      if (nextRoute) setAddressDraft(getRouteDisplayUrl(nextRoute));
      return next;
    });
  }, [nav.index, onReturnHome]);

  const innerSwipeHandlers = useSwipeBack({
    onBack: handleGoBack,
    enabled: nav.index > 0 && currentRoute.view !== 'page' && !evidenceItem && !menuOpen,
  });

  const handleGoForward = useCallback(() => {
    setMenuOpen(false);
    setNav(prev => {
      const next = goForwardRoute(prev);
      const nextRoute = next.entries[next.index];
      if (nextRoute) setAddressDraft(getRouteDisplayUrl(nextRoute));
      return next;
    });
  }, []);

  const handleSearchSubmit = useCallback(() => {
    setMenuOpen(false);
    const trimmed = addressDraft.trim();
    if (!trimmed || trimmed === 'netsurf://history') {
      navigateTo({ view: 'history' });
      return;
    }
    if (trimmed === 'netsurf://tabs') {
      navigateTo({ view: 'tabs' });
      return;
    }

    const matches = searchPages(allSearchablePages, trimmed);
    if (matches.length === 1) {
      navigateTo({ view: 'page', page: matches[0] });
      return;
    }
    navigateTo({ view: 'results', query: trimmed, matches });
  }, [addressDraft, allSearchablePages, navigateTo]);

  const handleReload = useCallback(() => {
    setMenuOpen(false);
    setAddressDraft(getRouteDisplayUrl(currentRoute));
  }, [currentRoute]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...(nav.index > 0 && currentRoute.view !== 'page' ? innerSwipeHandlers : {})}
        className="relative flex flex-col h-full w-full bg-[#F2F2F7] text-[#111827] select-none font-sans overflow-hidden"
      >
        <SlideStackView
          base={
            <BrowserBaseView
              route={baseRoute}
              brandName={BRAND.brandName}
              history={browserData.history}
              tabs={browserData.tabs}
              caseId={caseData.caseId}
              husbandShortName={caseData.husband.shortName}
              onOpenPage={(page) => navigateTo({ view: 'page', page })}
              onTriggerEvidence={setEvidenceItem}
            />
          }
          detailKey={currentRoute.view === 'page' ? `page-${nav.index}-${currentRoute.page.id}` : null}
          onDismissDetail={handleGoBack}
          swipeEnabled={!evidenceItem && !menuOpen}
          renderDetail={() =>
            currentRoute.view === 'page' ? (
              <BrowserPageView
                page={currentRoute.page}
                caseId={caseData.caseId}
                husbandShortName={caseData.husband.shortName}
                onTriggerEvidence={setEvidenceItem}
              />
            ) : null
          }
        />

        <BrowserToolbar
          addressDraft={addressDraft}
          onAddressDraftChange={setAddressDraft}
          onSubmitSearch={handleSearchSubmit}
          onReload={handleReload}
          canGoBack={nav.index > 0}
          canGoForward={nav.index < nav.entries.length - 1}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onOpenHistory={() => navigateTo({ view: 'history' })}
          onOpenTabs={() => navigateTo({ view: 'tabs' })}
          tabCount={browserData.tabs.length}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen(open => !open)}
          onCloseMenu={() => setMenuOpen(false)}
        />

        {evidenceItem && (
          <UniversalEvidenceModal
            isOpen={Boolean(evidenceItem)}
            item={evidenceItem}
            onPinEvidence={(suspect) => onTagSuspect(suspect, 'web-browser', evidenceItem.source)}
            onClose={() => setEvidenceItem(null)}
          />
        )}
      </div>
    </MotionConfig>
  );
};

export const appDefinition: AppDefinition = {
  dataKeys: ['web-browser'],
  appId: 'web-browser',
  displayName: BRAND.brandName,
  icon: IoCompass,
  iconAsset: webBrowserIcon,
  themeGradient: 'from-blue-600 to-indigo-700',
  themeColor: '#0284C7',
  bottomBarColor: '#F2F2F7',
  isLocked: false,
  component: WebBrowserApp,
};

export default WebBrowserApp;
