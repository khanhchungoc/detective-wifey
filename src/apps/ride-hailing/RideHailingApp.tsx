import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { IoCar, IoInformationCircleOutline } from 'react-icons/io5';
import { UniversalEvidenceModal, type UniversalEvidenceItem } from '../../features/investigation';
import { getAppBrand } from '../../shared/branding';
import type { AppDefinition, VirtualAppProps } from '../../shared/contracts/app-contracts';
import { useSwipeBack } from '../../shared/gestures/useSwipeBack';
import { useMotionState } from '../../shared/motion/useMotionState';
import { SlideStackView } from '../../shared/ui/SlideStackView';
import rideHailingIcon from './assets/ride-hailing-icon.svg';
import { RideAccountView } from './components/RideAccountView';
import { RideActivityView } from './components/RideActivityView';
import { RideBottomNav } from './components/RideBottomNav';
import { RideHomeView } from './components/RideHomeView';
import { RideNotificationsView } from './components/RideNotificationsView';
import { RideTripDetailView } from './components/RideTripDetailView';
import { readAppData } from './data';
import './rideHailing.css';
import type { ActivityFilter, RideHailingTab, RideTrip } from './types';

const BRAND = getAppBrand('ride-hailing');
const TOAST_DURATION_MS = 2400;

export const RideHailingApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
  onReturnHome,
}) => {
  const rideData = useMemo(
    () => readAppData(caseData.appsData?.['ride-hailing'] || {}),
    [caseData.appsData],
  );
  const [activeTab, setActiveTab] = useState<RideHailingTab>('home');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<RideTrip | null>(null);
  const [evidenceItem, setEvidenceItem] = useMotionState<UniversalEvidenceItem | null>(null, 'sheet');
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message }));
  }, []);

  const showUnavailableFeature = useCallback(
    (featureName: string) => {
      showToast(`${featureName}: Tính năng chưa có sẵn.`);
    },
    [showToast],
  );

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSelectTab = useCallback((tab: RideHailingTab) => {
    setActiveTab(tab);
    setToast(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, []);

  const handleOpenSearchFromHome = useCallback(() => {
    setActiveTab('activity');
    setSearchOpen(true);
    setToast(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Escape') return;
      if (evidenceItem) {
        event.stopPropagation();
        setEvidenceItem(null);
      } else if (selectedTrip) {
        event.stopPropagation();
        setSelectedTrip(null);
      } else if (activeTab !== 'home') {
        event.stopPropagation();
        handleSelectTab('home');
      } else {
        onReturnHome();
      }
    },
    [activeTab, evidenceItem, handleSelectTab, onReturnHome, selectedTrip, setEvidenceItem],
  );

  const tabSwipeHandlers = useSwipeBack({
    onBack: () => handleSelectTab('home'),
    enabled: activeTab !== 'home' && !selectedTrip && !evidenceItem,
  });

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...(activeTab !== 'home' && !selectedTrip ? tabSwipeHandlers : {})}
        onKeyDown={handleKeyDown}
        className="app-ride-hailing relative flex h-full min-h-0 w-full flex-col overflow-hidden select-none font-sans"
      >
        <SlideStackView
          detailKey={selectedTrip ? selectedTrip.id : null}
          onDismissDetail={() => setSelectedTrip(null)}
          swipeEnabled={!evidenceItem}
          base={
            <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
              {/* Scrollable Screen Viewport */}
              <main
                ref={scrollContainerRef}
                aria-label={BRAND.brandName}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                {activeTab === 'home' && (
                  <RideHomeView
                    caseId={caseData.caseId}
                    recentTrips={rideData.trips}
                    onOpenSearch={handleOpenSearchFromHome}
                    onOpenActivity={() => handleSelectTab('activity')}
                    onOpenTrip={setSelectedTrip}
                    onTriggerEvidence={setEvidenceItem}
                    onUnavailableFeature={showUnavailableFeature}
                  />
                )}

                {activeTab === 'activity' && (
                  <RideActivityView
                    caseId={caseData.caseId}
                    trips={rideData.trips}
                    filter={activityFilter}
                    searchOpen={searchOpen}
                    searchQuery={searchQuery}
                    onFilterChange={setActivityFilter}
                    onToggleSearch={() => {
                      setSearchOpen((prev) => {
                        if (prev) setSearchQuery('');
                        return !prev;
                      });
                    }}
                    onSearchQueryChange={setSearchQuery}
                    onOpenTrip={setSelectedTrip}
                    onTriggerEvidence={setEvidenceItem}
                    onUnavailableFeature={showUnavailableFeature}
                  />
                )}

                {activeTab === 'notifications' && (
                  <RideNotificationsView
                    caseId={caseData.caseId}
                    notifications={rideData.notifications}
                    trips={rideData.trips}
                    onOpenTrip={setSelectedTrip}
                    onTriggerEvidence={setEvidenceItem}
                  />
                )}

                {activeTab === 'account' && (
                  <RideAccountView
                    husband={caseData.husband}
                    tripCount={rideData.trips.length}
                    onUnavailableFeature={showUnavailableFeature}
                  />
                )}
              </main>

              {/* Floating Glass 4-Tab Bottom Bar */}
              <RideBottomNav
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                unreadCount={rideData.unreadBadge}
              />
            </div>
          }
          renderDetail={(requestClose) =>
            selectedTrip ? (
              <RideTripDetailView
                trip={selectedTrip}
                caseId={caseData.caseId}
                onBack={requestClose}
                onRebook={() => showUnavailableFeature('Đặt lại chuyến')}
                onTriggerEvidence={setEvidenceItem}
              />
            ) : null
          }
        />

        {/* In-App Floating Feature Unavailable Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key="grap-toast"
              data-grap-toast="true"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 10, scale: 0.95, x: '-50%' }}
              animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
              exit={{ opacity: 0, y: 8, scale: 0.95, x: '-50%' }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="glass-elevated pointer-events-none absolute bottom-[88px] left-1/2 z-50 flex max-w-[90%] w-max items-center gap-2 rounded-full px-4 py-2 text-white shadow-2xl"
            >
              <IoInformationCircleOutline aria-hidden="true" className="h-4 w-4 text-[#34D399] shrink-0" />
              <span className="text-ios-footnote font-medium text-white/95 truncate">
                {toast.message}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Universal Blurred Pop-up on Long Press */}
        {evidenceItem && (
          <UniversalEvidenceModal
            isOpen={Boolean(evidenceItem)}
            item={evidenceItem}
            onPinEvidence={(suspect) => onTagSuspect(suspect, 'ride-hailing', evidenceItem.source)}
            onClose={() => setEvidenceItem(null)}
          />
        )}
      </div>
    </MotionConfig>
  );
};

export const appDefinition: AppDefinition = {
  dataKeys: ['ride-hailing'],
  appId: 'ride-hailing',
  displayName: BRAND.brandName,
  icon: IoCar,
  iconAsset: rideHailingIcon,
  themeGradient: 'from-emerald-500 to-green-600',
  themeColor: '#F3F4F6',
  bottomBarColor: '#F3F4F6',
  isLocked: false,
  component: RideHailingApp,
};

export default RideHailingApp;
