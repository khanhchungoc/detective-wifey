import React, { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AppVisibilityContext } from '../../shared/ui/AppVisibilityContext';
import { readMessagingData } from './data';
import { isHiddenThread, threadLockId } from '../../shared/data/hiddenThread';
import { VirtualAppProps, AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';
import type { EvidenceSource } from '../../shared/contracts/evidence';
import { IoChatbubbleOutline } from 'react-icons/io5';
import messagingIcon from './assets/messaging-icon.svg';
import { MessagingTab, MessagingBottomNav } from './components/MessagingBottomNav';
import { MessagingInboxView } from './components/MessagingInboxView';
import { MessagingChatThreadView } from './components/MessagingChatThreadView';
import { MessagingContactsView } from './components/MessagingContactsView';
import { MessagingProfileView } from './components/MessagingProfileView';
import { MessagingDiscoverView } from './components/MessagingDiscoverView';
import { MessagingTimelineView } from './components/MessagingTimelineView';
import { MessagingMyDocumentsView } from './components/MessagingMyDocumentsView';
import { MessagingThread, MessagingContact, MessagingCloudDocument } from './types';
import { ContactAvatarPhotoPreview, type AvatarPreviewTarget } from '../../shared/ui/ContactAvatar';
import {
  FullscreenImageViewer,
  measureImageOriginDelta,
  type ImageOriginDelta,
} from '../../shared/ui/FullscreenImageViewer';

export const InternetMessagingApp: React.FC<VirtualAppProps> = ({
  caseData,
  onTagSuspect,
  onReturnHome,
  onTryUnlock,
  unlockedChallenges,
  initialThreadId,
  onRequestUnlock,
}) => {
  const messagingData = readMessagingData(
    caseData.appsData?.['internet-messaging'],
  );

  const threads: MessagingThread[] = messagingData.threads || [];
  const otherThreads: MessagingThread[] = messagingData.otherThreads || [];
  const contacts: MessagingContact[] = messagingData.contacts || [];
  const cloudDocuments: MessagingCloudDocument[] = messagingData.cloudDocuments || [];

  const currentUser = messagingData.currentUser;

  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<MessagingTab>('messages');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId ?? null);
  const [showCloudDrawer, setShowCloudDrawer] = useState(false);

  const allThreads = [...threads, ...otherThreads];
  const isHidden = (thread: MessagingThread) => isHiddenThread(thread, caseData.lockChallenges);
  const isLocked = (thread: MessagingThread) => {
    const lockId = threadLockId(thread, caseData.lockChallenges);
    return Boolean(lockId && !unlockedChallenges.has(lockId));
  };
  const shownThreads = threads.filter((t) => !isHidden(t));
  const shownOtherThreads = otherThreads.filter((t) => !isHidden(t));
  /** Thread ids of the hidden list opened by a code in the search box. Null while it is closed. */
  const [hiddenListIds, setHiddenListIds] = useState<string[] | null>(null);

  // Routed to a hidden chat: ask for its PIN. It stays out of every view until solved.
  useEffect(() => {
    const target = allThreads.find((t) => t.threadId === initialThreadId);
    if (target && isLocked(target)) onRequestUnlock?.(threadLockId(target, caseData.lockChallenges)!);
    // Once per mount: a cancelled PIN pad must not come back.
  }, []);

  // Leaving the app hides the hidden chats again.
  const isAppVisible = useContext(AppVisibilityContext);
  useEffect(() => {
    if (isAppVisible) return;
    setHiddenListIds(null);
    setSelectedThreadId((id) => (allThreads.some((t) => t.threadId === id && isHidden(t)) ? null : id));
  }, [isAppVisible]);

  /** A code typed in the search box opens the list of hidden chats it unlocks. */
  const openByCode = (code: string): boolean => {
    const ids = allThreads.filter((thread) => {
      const lockId = threadLockId(thread, caseData.lockChallenges);
      return Boolean(lockId && onTryUnlock?.(lockId, code));
    }).map((thread) => thread.threadId);
    if (!ids.length) return false;
    setSelectedThreadId(null);
    setHiddenListIds(ids);
    return true;
  };
  const [avatarPreview, setAvatarPreview] = useState<{
    name: string;
    avatarIndex?: number;
    isGroup?: boolean;
    originDelta: ImageOriginDelta | null;
  } | null>(null);
  const detailLayerRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const swipeProgressRef = useRef(0);
  const swipeDisplacementRef = useRef(0);
  const closingRef = useRef(false);
  const activeAnimsRef = useRef<Animation[]>([]);

  const DETAIL_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const isReducedMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const cancelActiveAnims = () => {
    for (const anim of activeAnimsRef.current) {
      anim.cancel();
    }
    activeAnimsRef.current = [];
  };

  // Active chat thread if any
  const activeThread = allThreads.find((t) => t.threadId === selectedThreadId && !isLocked(t));

  const isDetailActive = Boolean((selectedThreadId && activeThread) || showCloudDrawer);
  const detailKey = selectedThreadId && activeThread ? `thread-${activeThread.threadId}` : showCloudDrawer ? 'cloud' : null;

  useLayoutEffect(() => {
    if (!detailKey) return;
    closingRef.current = false;
    swipeProgressRef.current = 0;
    swipeDisplacementRef.current = 0;
    cancelActiveAnims();

    const detailEl = detailLayerRef.current;
    const scrimEl = scrimRef.current;
    if (detailEl) detailEl.style.pointerEvents = '';
    if (scrimEl) scrimEl.style.opacity = '1';

    if (isReducedMotion() || !detailEl || typeof detailEl.animate !== 'function') return;

    const anims: Animation[] = [
      detailEl.animate(
        [{ transform: 'translate3d(100%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }],
        { duration: 280, easing: DETAIL_EASE }
      ),
    ];
    if (scrimEl && typeof scrimEl.animate === 'function') {
      anims.push(scrimEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: DETAIL_EASE }));
    }
    activeAnimsRef.current = anims;
    return () => cancelActiveAnims();
  }, [detailKey]);

  const handleDetailSwipeProgress = (progress: number, displacement: number) => {
    if (activeAnimsRef.current.length > 0) {
      cancelActiveAnims();
    }
    swipeProgressRef.current = progress;
    swipeDisplacementRef.current = displacement;
    if (scrimRef.current) {
      scrimRef.current.style.opacity = String(Math.max(0, 1 - progress));
    }
  };

  const handleDetailSwipeEnd = (committed: boolean) => {
    if (committed) return;
    const fromOpacity = Math.max(0, 1 - swipeProgressRef.current);
    swipeProgressRef.current = 0;
    swipeDisplacementRef.current = 0;
    const scrimEl = scrimRef.current;
    if (!scrimEl) return;
    scrimEl.style.opacity = '1';
    if (!isReducedMotion() && typeof scrimEl.animate === 'function' && fromOpacity < 1) {
      scrimEl.animate([{ opacity: fromOpacity }, { opacity: 1 }], { duration: 280, easing: DETAIL_EASE });
    }
  };

  const closeDetail = (commitClose: () => void) => {
    if (closingRef.current) return;
    const displacementPx = swipeDisplacementRef.current;
    const progress = swipeProgressRef.current;
    swipeProgressRef.current = 0;
    swipeDisplacementRef.current = 0;

    const detailEl = detailLayerRef.current;
    const scrimEl = scrimRef.current;
    if (isReducedMotion() || !detailEl || typeof detailEl.animate !== 'function') {
      commitClose();
      return;
    }

    closingRef.current = true;
    cancelActiveAnims();
    detailEl.style.pointerEvents = 'none';

    // Clear any inline swipe displacement on the inner detail surface so outer + inner transforms never double-stack for a frame.
    const innerSurface = detailEl.firstElementChild;
    if (innerSurface instanceof HTMLElement) {
      innerSurface.style.transform = '';
    }

    const duration = displacementPx > 0 ? Math.max(150, Math.round(280 * (1 - progress))) : 280;
    const fromTransform = displacementPx > 0 ? `translate3d(${displacementPx}px, 0, 0)` : 'translate3d(0, 0, 0)';
    // Lock final off-screen transform inline so cancelling animations on unmount can never flash back to 0px.
    detailEl.style.transform = 'translate3d(100%, 0, 0)';
    const detailAnim = detailEl.animate(
      [{ transform: fromTransform }, { transform: 'translate3d(100%, 0, 0)' }],
      { duration, easing: DETAIL_EASE }
    );
    const anims: Animation[] = [detailAnim];

    if (scrimEl && typeof scrimEl.animate === 'function') {
      const fromOpacity = Math.max(0, 1 - progress);
      scrimEl.style.opacity = '0';
      anims.push(
        scrimEl.animate([{ opacity: fromOpacity }, { opacity: 0 }], {
          duration,
          easing: DETAIL_EASE,
        })
      );
    }
    activeAnimsRef.current = anims;

    const finish = () => {
      closingRef.current = false;
      commitClose();
    };
    void detailAnim.finished.then(finish, finish);
  };

  const handleTag = (suspectName: string, source?: EvidenceSource) => {
    onTagSuspect(suspectName, 'internet-messaging', source);
  };

  const openAvatarPreview = useCallback((target: AvatarPreviewTarget) => {
    setAvatarPreview({
      name: target.name,
      avatarIndex: target.avatarIndex,
      isGroup: target.isGroup,
      originDelta: measureImageOriginDelta(rootRef.current, target.originElement),
    });
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative flex flex-col h-full w-full bg-[#FFFFFF] text-[#0F172A] select-none font-sans overflow-hidden min-h-[44px]"
    >
      {/* Viewport Content */}
      <div
        className="flex-1 flex flex-col min-h-0 relative overflow-hidden"
        inert={Boolean(avatarPreview)}
        aria-hidden={Boolean(avatarPreview)}
      >
        {/* Base Layer: Screens with Bottom Tab Bar (z-10 stacking context stays strictly behind z-20 detail views) */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="absolute inset-0 z-10 flex flex-col min-h-0 overflow-hidden transform-gpu"
          inert={isDetailActive}
          aria-hidden={isDetailActive}
        >
          <div data-motion-content className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
            {activeTab === 'messages' && (
              <MessagingInboxView
                caseId={caseData.caseId}
                contacts={contacts}
                threads={hiddenListIds ? allThreads.filter((t) => hiddenListIds.includes(t.threadId)) : shownThreads}
                otherThreads={shownOtherThreads}
                onCloseHidden={hiddenListIds ? () => setHiddenListIds(null) : undefined}
                cloudDocuments={cloudDocuments}
                onSelectThread={(id) => {
                  swipeProgressRef.current = 0;
                  setSelectedThreadId(id);
                }}
                onSearchCode={openByCode}
                onTagSuspect={handleTag}
                onReturnHome={onReturnHome}
                onOpenMyDocuments={() => {
                  swipeProgressRef.current = 0;
                  setShowCloudDrawer(true);
                }}
                onPreviewAvatar={openAvatarPreview}
              />
            )}

            {activeTab === 'contacts' && (
              <MessagingContactsView
                caseId={caseData.caseId}
                contacts={contacts}
                onTagSuspect={handleTag}
                onReturnHome={onReturnHome}
                onPreviewAvatar={openAvatarPreview}
              />
            )}

            {activeTab === 'discover' && (
              <MessagingDiscoverView
                discoverData={messagingData.discoverData}
                onTagSuspect={handleTag}
              />
            )}

            {activeTab === 'timeline' && (
              <MessagingTimelineView
                timelinePosts={messagingData.timelinePosts}
                onTagSuspect={handleTag}
              />
            )}

            {activeTab === 'profile' && currentUser && (
              <MessagingProfileView
                currentUser={currentUser}
                cloudDocuments={cloudDocuments}
                onOpenCloudDrawer={() => {
                  swipeProgressRef.current = 0;
                  setShowCloudDrawer(true);
                }}
                onReturnHome={onReturnHome}
                onTagSuspect={handleTag}
              />
            )}
          </div>

          {/* Bottom 5-Tab Bar (kept mounted in base layer behind detail views for flicker-free push/pop) */}
          <MessagingBottomNav
            activeTab={activeTab}
            onTabChange={(tab) => {
              setHiddenListIds(null);
              setActiveTab(tab);
            }}
            messageBadgeCount={[...shownThreads, ...shownOtherThreads].reduce((total, thread) => total + (thread.unreadCount ?? 0), 0)}
          />

          {/* Dimmed Scrim Overlay over previous screen when a detail screen is active */}
          {isDetailActive && (
            <div
              ref={scrimRef}
              aria-hidden="true"
              className="absolute inset-0 bg-black/35 z-10 pointer-events-none will-change-[opacity]"
            />
          )}
        </div>

        {/* Top Layer: Active Chat Thread & My Documents (compositor-thread WAAPI slide, 120Hz flicker-free) */}
        {isDetailActive && (
          <div
            ref={detailLayerRef}
            key={detailKey}
            style={{ backfaceVisibility: 'hidden' }}
            className="absolute inset-0 z-20 will-change-transform"
          >
            {selectedThreadId && activeThread ? (
              <MessagingChatThreadView
                caseId={caseData.caseId}
                contacts={contacts}
                husbandFullName={caseData.husband.fullName}
                thread={activeThread}
                onBack={() => closeDetail(() => setSelectedThreadId(null))}
                onTagSuspect={handleTag}
                onSwipeProgress={handleDetailSwipeProgress}
                onSwipeEnd={handleDetailSwipeEnd}
                onPreviewAvatar={openAvatarPreview}
                isAvatarPreviewOpen={Boolean(avatarPreview)}
              />
            ) : (
              <MessagingMyDocumentsView
                documents={cloudDocuments}
                husbandFullName={caseData.husband.fullName}
                onBack={() => closeDetail(() => setShowCloudDrawer(false))}
                onTagSuspect={handleTag}
                onSwipeProgress={handleDetailSwipeProgress}
                onSwipeEnd={handleDetailSwipeEnd}
              />
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {avatarPreview && (
          <FullscreenImageViewer
            key={`avatar-${avatarPreview.name}-${avatarPreview.avatarIndex ?? 'auto'}`}
            contentKey={`avatar-${avatarPreview.name}-${avatarPreview.avatarIndex ?? 'auto'}`}
            title={avatarPreview.name}
            backLabel="Quay lại"
            backAriaLabel="Đóng ảnh đại diện"
            onBack={() => setAvatarPreview(null)}
            originDelta={avatarPreview.originDelta}
            zIndexClassName="z-50"
          >
            <ContactAvatarPhotoPreview
              name={avatarPreview.name}
              avatarIndex={avatarPreview.avatarIndex}
              isGroup={avatarPreview.isGroup}
              className="w-full h-full"
            />
          </FullscreenImageViewer>
        )}
      </AnimatePresence>
    </div>
  );
};

const BRAND = getAppBrand('internet-messaging');

export const appDefinition: AppDefinition = {
  dataKeys: ['internet-messaging'],
  appId: 'internet-messaging',
  displayName: BRAND.brandName,
  icon: IoChatbubbleOutline,
  iconAsset: messagingIcon,
  themeGradient: 'from-blue-500 to-sky-600',
  themeColor: '#0088FF',
  bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: InternetMessagingApp,
};

export default InternetMessagingApp;
