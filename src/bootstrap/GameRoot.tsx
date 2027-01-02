import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { PhoneShell, isNotificationHintSeen } from '../shell';
import husbandWallpaperUrl from '../shell/assets/husband-01-technosoft-selfie-wallpaper-v3.webp';
import { getAppDefinition, APP_REGISTRY, DOCK_APP_IDS, UPPER_GRID_APP_IDS, ALL_LAUNCHER_APP_IDS, preloadApps } from './appRegistry';
import { createAppContext } from './appContext';
import { prefetchLevelMedia } from './levelMedia';
import { getAvailableLevels, getCaseMasters, loadCaseByLevel, LevelSelectorSheet } from '../features/case-runtime';
import { LocalStorageAdapter, type GameStateRepository } from '../features/session';
import { PlaySession } from '../features/play-session';
import { SharedPinLockpad } from '../features/locks';
import { PinnedEvidenceContext, pinnedRecordIds, unpinRecord } from '../features/investigation';

const WifeNotebookModal = lazy(() =>
  import('../features/wife-notebook').then(m => ({ default: m.WifeNotebookModal })),
);
import {
  GameStartupScreen,
  preloadImageAssets,
  LevelSelectorHub,
  LevelContextBriefing,
  CaughtGameOverModal,
  EpilogueNotice,
  buildHusbandProfiles,
  buildLevelCards,
  buildCaseBriefing,
  buildLockscreenConfig,
  introAudioPlayer,
} from '../features/game-flow';
import type { CaseConfig, EpilogueNotification } from '../shared/contracts/case-schema';
import { ConfirmDialog } from '../shared/ui/ConfirmDialog';
import type { AppDefinition, AppId } from '../shared/contracts/app-contracts';
import type { GameFlowStage, LevelCardItem } from '../shared/contracts/game-flow';
import { appTransition, transition } from '../shared/motion/transition';
import { AnchoredOverlay } from '../shared/ui/AnchoredOverlay';
import { getAppBadgeCount } from '../shared/data/appBadge';
import {
  TUTORIAL_STEP_DELAY_MS,
  TutorialHintButton,
  TutorialPopupGuide,
  createInitialTutorialState,
  dismissCurrentPopup,
  deriveLevel0Pins,
  readLevel0Status,
  replayTutorialHint,
  resolveNextTutorialStep,
  skipGoalWhenProgressed,
  skipTutorialGuide,
  triggerTutorialStep,
  writeLevel0Status,
  type TutorialProgressState,
} from '../features/tutorial';
import { SixthSenseButton, hintedAppId } from '../features/sixth-sense';
import { RetainedApp } from './RetainedAppView';
import { setMusicSoft, installGameAudio, playSfx, requestMusic, setGameAudioMuted } from '../shared/audio/gameAudio';

const getSourceApp = (id: string) => APP_REGISTRY[id];

export function GameRoot({ repository, initialCaseConfig, initialStage = 'startup' }: {
  repository?: GameStateRepository;
  initialCaseConfig?: CaseConfig;
  initialStage?: GameFlowStage;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [flowStage, setFlowStage] = useState<GameFlowStage>(initialStage);
  const [briefingRecallOpen, setBriefingRecallOpen] = useState(false);
  const [restartConfirmOpen, setRestartConfirmOpen] = useState(false);
  const [pendingLevelCard, setPendingLevelCard] = useState<LevelCardItem | null>(null);
  const [epilogue, setEpilogue] = useState<EpilogueNotification | null>(null);
  const clearEpilogue = useCallback(() => setEpilogue(null), []);
  const [openNotebookCase, setOpenNotebookCase] = useState<string | null>(null);
  // Per app, so routing one app never remounts another. A new request remounts that app on the thread, once.
  const [threadRoutes, setThreadRoutes] = useState<{
    sessionId: number;
    apps: Partial<Record<AppId, { threadId: string; request: number }>>;
  } | null>(null);
  const [game] = useState(() => new PlaySession({
    repository: repository ?? new LocalStorageAdapter(), loadCaseByLevel, getAvailableLevels, getAppDefinition,
    now: Date.now,
    schedule: (callback, delay) => { const timer = setTimeout(callback, delay); return () => clearTimeout(timer); },
    onCaught: () => {
      setOpenNotebookCase(null);
      setBriefingRecallOpen(false);
      setRestartConfirmOpen(false);
    },
  }, initialCaseConfig));
  const state = useSyncExternalStore(game.subscribe, game.getSnapshot, game.getSnapshot);
  useEffect(() => { void game.initialize(); return game.stop; }, [game]);
  const { caseConfig, activeAppId, pendingChallenge } = state;
  const isMuted = state.playerProgress.audioMutePreference;
  const handleToggleMute = useCallback(() => {
    game.toggleAudioMute();
  }, [game]);
  useEffect(installGameAudio, []);
  useEffect(() => setGameAudioMuted(isMuted), [isMuted]);
  // Menu theme up to the lock screen, then the lock theme, softer, for the lock screen and play.
  // The confrontation swaps in the showdown theme.
  const onPhone = flowStage === 'phone-lockscreen' || flowStage === 'phone-home';
  useEffect(() => requestMusic(onPhone ? 'lock' : 'menu'), [onPhone]);
  useEffect(() => setMusicSoft(onPhone), [onPhone]);
  const currentRoutes = threadRoutes?.sessionId === state.appSessionId ? threadRoutes.apps : undefined;
  const notebookOpen = openNotebookCase === caseConfig.caseId;
  const caseTitle = useMemo(() => {
    const match = getAvailableLevels(caseConfig.husbandId).find(lvl => lvl.caseId === caseConfig.caseId);
    return match?.levelTitle.replace(/^MÀN\s+\d+(?:\s*\([^)]*\))?:\s*/i, '').trim() || `Hồ sơ ${caseConfig.husband.shortName}`;
  }, [caseConfig.caseId, caseConfig.husbandId, caseConfig.husband.shortName]);
  const activeApp = activeAppId !== 'home' ? getAppDefinition(activeAppId) ?? null : null;
  const contexts = useMemo(() => Object.fromEntries(Object.values(APP_REGISTRY)
    .map(app => [app.appId, createAppContext(caseConfig, app.appId)])), [caseConfig]);
  const appBadgeCounts = useMemo(() => Object.fromEntries(ALL_LAUNCHER_APP_IDS
    .map(id => [id, getAppBadgeCount(id, caseConfig.appsData, caseConfig.lockChallenges, state.unlockedChallenges)])), [caseConfig, state.unlockedChallenges]);
  // Level-scoped app enablement: up to 12 apps displayed on SpringBoard, with out-of-scope apps disabled.
  const enabledAppIds = useMemo(() => new Set(
    (caseConfig.activeAppIds || [])
      .flatMap(id => id === 'comms' ? ['phone', 'messages'] : [id])
      .filter(id => !(caseConfig.grayedOutAppIds || []).includes(id as AppId))
  ), [caseConfig.activeAppIds, caseConfig.grayedOutAppIds]);

  const disabledAppIds = useMemo(() => (
    ALL_LAUNCHER_APP_IDS.filter(id => !enabledAppIds.has(id))
  ), [enabledAppIds]);

  // Download this level's media as soon as the player enters it. Menus download nothing.
  const inLevel = flowStage !== 'startup' && flowStage !== 'level-selector';
  useEffect(() => {
    if (inLevel) void prefetchLevelMedia(caseConfig, enabledAppIds);
  }, [inLevel, caseConfig, enabledAppIds]);

  useEffect(() => {
    if (flowStage !== 'phone-lockscreen' && flowStage !== 'phone-home') return;
    const timer = window.setTimeout(() => preloadApps(enabledAppIds), 80);
    return () => window.clearTimeout(timer);
  }, [flowStage, enabledAppIds]);

  const upper = useMemo(() => (
    UPPER_GRID_APP_IDS.map(getAppDefinition).filter((app): app is AppDefinition => Boolean(app))
  ), []);
  const dock = useMemo(() => (
    DOCK_APP_IDS.map(getAppDefinition).filter((app): app is AppDefinition => Boolean(app))
  ), []);

  const husbands = useMemo(() => buildHusbandProfiles(getCaseMasters()), []);
  const levelCards = useMemo(
    () => buildLevelCards(
      game.availableLevels(),
      state.playerProgress.unlockedLevel,
      state.playerProgress.bestStarRatings,
    ),
    [game, state.playerProgress.unlockedLevel, state.playerProgress.bestStarRatings],
  );
  const activeHusband = useMemo(
    () => husbands.find(h => h.husbandId === caseConfig.husbandId) ?? husbands[0],
    [husbands, caseConfig.husbandId],
  );
  const activeBriefing = useMemo(
    () => buildCaseBriefing(caseConfig, caseTitle, activeHusband),
    [caseConfig, caseTitle, activeHusband],
  );
  // The start button waits only for the next screen's picture. The wallpaper loads while the player picks a case.
  const startupPreloadAssets = useMemo(() => [husbands[0].portraitUrl], [husbands]);
  useEffect(() => {
    if (flowStage !== 'level-selector') return undefined;
    // Pictures of the next screens, so they are there when those screens open.
    const next = husbands.flatMap(husband => [husband.portraitUrl, husband.wifeProfile?.portraitUrl]);
    return preloadImageAssets([...new Set([husbandWallpaperUrl, ...next.filter(url => url !== undefined)])], () => {}, () => {});
  }, [flowStage, husbands]);
  const lockscreenConfig = useMemo(
    () => buildLockscreenConfig(caseConfig, husbandWallpaperUrl, (appId) => {
      const def = APP_REGISTRY[appId];
      return def
        ? { appName: def.displayName, icon: def.icon, iconAsset: def.iconAsset, themeGradient: def.themeGradient }
        : undefined;
    }),
    [caseConfig],
  );

  // Stable callbacks let retained apps and the closed notebook skip updates that do not concern them.
  const returnHome = useCallback(() => {
    const current = game.getSnapshot().activeAppId;
    if (current !== 'home') appTransition('close', current, game.returnHome);
  }, [game]);
  const launch = useCallback((id: AppId) => {
    if (id === game.getSnapshot().activeAppId) return;
    if (disabledAppIds.includes(id)) {
      game.notify('Sắp ra mắt');
      return;
    }
    appTransition('open', id, () => game.launch(id));
  }, [game, disabledAppIds]);
  const requestUnlock = useCallback((id: string) => transition('sheet-in', () => game.requestUnlock(id)), [game]);
  const openThread = useCallback((appId: AppId, threadId: string) => {
    if (!enabledAppIds.has(appId)) return false;
    transition('push', () => {
      const sessionId = game.getSnapshot().appSessionId;
      setThreadRoutes(routes => {
        const apps = routes?.sessionId === sessionId ? routes.apps : {};
        return { sessionId, apps: { ...apps, [appId]: { threadId, request: (apps[appId]?.request ?? 0) + 1 } } };
      });
      game.launch(appId);
    });
    return true;
  }, [game, enabledAppIds]);
  const openMessages = useCallback((threadId: string) => openThread('messages', threadId), [openThread]);
  const closeNotebook = useCallback(() => setOpenNotebookCase(null), []);
  const navigateToSource = useCallback((appId: AppId) => {
    setOpenNotebookCase(null);
    launch(appId);
  }, [launch]);

  const [lockscreenReturnStage, setLockscreenReturnStage] = useState<'level-selector' | 'level-context'>('level-context');
  const isLevel0 = caseConfig.levelNumber === 0;
  const [controlCenterLearned, setControlCenterLearned] = useState(isNotificationHintSeen);
  const handleControlCenterOpen = useCallback(() => setControlCenterLearned(true), []);
  const [tutorialState, setTutorialState] = useState<TutorialProgressState>(() => createInitialTutorialState());
  const [appViews, setAppViews] = useState<Record<string, { tab?: string; detailId?: string | null }>>({});
  const [wonLevel0Beats, setWonLevel0Beats] = useState<string[]>([]);
  const [confrontationActive, setConfrontationActive] = useState(false);
  const [levelCompleted, setLevelCompleted] = useState(false);

  useEffect(() => {
    if (isLevel0) {
      setTutorialState(createInitialTutorialState());
      setAppViews({});
      setWonLevel0Beats([]);
      setConfrontationActive(false);
      setLevelCompleted(false);
    }
  }, [isLevel0, state.appSessionId]);

  const viewChangeHandlers = useMemo(() => ({
    messages: (view: { tab?: string; detailId?: string | null }) =>
      setAppViews(prev => (prev.messages?.tab === view.tab && prev.messages?.detailId === view.detailId ? prev : { ...prev, messages: view })),
    phone: (view: { tab?: string; detailId?: string | null }) =>
      setAppViews(prev => (prev.phone?.tab === view.tab && prev.phone?.detailId === view.detailId ? prev : { ...prev, phone: view })),
    photos: (view: { tab?: string; detailId?: string | null }) =>
      setAppViews(prev => (prev.photos?.tab === view.tab && prev.photos?.detailId === view.detailId ? prev : { ...prev, photos: view })),
  }), []);

  const handleWonBeatsChange = useCallback((beatIds: string[]) => {
    setWonLevel0Beats(prev => (
      prev.length === beatIds.length && prev.every((id, index) => id === beatIds[index])
        ? prev
        : beatIds
    ));
  }, []);

  const pinnedEvidence = useMemo(() => ({
    recordIds: pinnedRecordIds(state.taggedSuspects),
    unpin: (recordId: string) => game.updateTaggedSuspects(unpinRecord(game.getSnapshot().taggedSuspects, recordId)),
  }), [game, state.taggedSuspects]);
  const level0Pins = useMemo(() => deriveLevel0Pins(state.taggedSuspects), [state.taggedSuspects]);
  useEffect(() => {
    if (isLevel0) setTutorialState(prev => skipGoalWhenProgressed(prev, level0Pins));
  }, [isLevel0, level0Pins, state.appSessionId]);

  const nextTutorialStep = useMemo(() => {
    if (!isLevel0 || flowStage !== 'phone-home') return null;
    const goalDismissed = tutorialState.seenSteps.includes('goal')
      && (tutorialState.activeStep !== 'goal' || tutorialState.dismissedCurrentPopup);
    return resolveNextTutorialStep({
      activeAppId,
      notebookOpen,
      messagesThreadId: appViews.messages?.detailId ?? null,
      phoneContactId: appViews.phone?.detailId ?? null,
      ...level0Pins,
      aliasVerified: wonLevel0Beats.includes('beat_l0_01'),
      alibiVerified: wonLevel0Beats.includes('beat_l0_02'),
      confrontationActive,
      levelCompleted,
      goalDismissed,
      controlCenterLearned,
      sixthSenseTried: Boolean(state.sixthSense.targetNodeId),
    }, tutorialState.seenSteps);
  }, [
    isLevel0,
    flowStage,
    activeAppId,
    notebookOpen,
    appViews,
    level0Pins,
    wonLevel0Beats,
    confrontationActive,
    levelCompleted,
    controlCenterLearned,
    state.sixthSense.targetNodeId,
    tutorialState.seenSteps,
    tutorialState.activeStep,
    tutorialState.dismissedCurrentPopup,
  ]);

  useEffect(() => {
    if (!nextTutorialStep) return undefined;
    if (nextTutorialStep !== 'complete') {
      if (tutorialState.guideSkipped || tutorialState.seenSteps.includes(nextTutorialStep)) {
        return undefined;
      }
      if (!tutorialState.dismissedCurrentPopup && tutorialState.activeStep !== null) {
        return undefined;
      }
    }
    // Wait while the pin dialog or the menu is open, so a hint never covers their buttons.
    const timer = window.setInterval(() => {
      if (document.querySelector('.ios-evidence-modal, [data-control-center-trigger][aria-expanded="true"]')) return;
      window.clearInterval(timer);
      setTutorialState(prev => triggerTutorialStep(prev, nextTutorialStep));
    }, TUTORIAL_STEP_DELAY_MS);
    return () => window.clearInterval(timer);
  }, [
    nextTutorialStep,
    tutorialState.guideSkipped,
    tutorialState.seenSteps,
    tutorialState.dismissedCurrentPopup,
    tutorialState.activeStep,
  ]);

  const handleSelectLevelCard = (card: LevelCardItem, replaceSave = false) => {
    if (card.comingSoon) return;
    const ongoing = state.ongoingSession;
    if (!replaceSave && ongoing && ongoing.caseId !== card.caseId
      && (ongoing.taggedSuspects.length > 0 || ongoing.unlockedChallenges.length > 0)) {
      setPendingLevelCard(card);
      return;
    }
    if (!card.isGuide && readLevel0Status() === 'not_started') {
      writeLevel0Status('skipped');
    }
    if (state.ongoingSession?.caseId === card.caseId) {
      if (game.resumeOngoing()) {
        playSfx('folder');
        setLockscreenReturnStage('level-selector');
        setFlowStage('phone-lockscreen');
        return;
      }
    }
    if (game.selectLevel(card.levelNumber)) {
      playSfx('folder');
      introAudioPlayer.unlock();
      setLockscreenReturnStage('level-context');
      setFlowStage('level-context');
    }
  };

  // Every "play again" button clears the level and plays its opening dialogue from the first line.
  const replayLevel = () => {
    setOpenNotebookCase(null);
    setBriefingRecallOpen(false);
    void game.restart();
    introAudioPlayer.unlock();
    setLockscreenReturnStage('level-context');
    setFlowStage('level-context');
  };

  const stageTransition = prefersReducedMotion
    ? { duration: 0.12 }
    : { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const };

  const stageKey =
    flowStage === 'phone-lockscreen' || flowStage === 'phone-home'
      ? 'phone-stage'
      : flowStage;

  const earnedStars = useMemo(
    () => Object.values(state.playerProgress.bestStarRatings).reduce((sum, rating) => sum + rating, 0),
    [state.playerProgress.bestStarRatings],
  );
  const maxStars = useMemo(() => Math.max(1, game.availableLevels().length) * 3, [game]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="w-full h-[100dvh] flex justify-center items-center overflow-hidden bg-game-backdrop">
        {flowStage === 'startup' ? (
          <motion.div
            key="startup"
            data-ui-click
            className="w-full h-full flex justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={stageTransition}
          >
            <GameStartupScreen
              preloadAssets={startupPreloadAssets}
              hasOngoingGame={Boolean(state.ongoingSession)}
              ongoingLevelNumber={state.ongoingSession?.levelNumber}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              earnedStars={earnedStars}
              maxStars={maxStars}
              onContinue={() => {
                if (game.resumeOngoing()) {
                  setFlowStage('phone-home');
                }
              }}
              onStart={() => setFlowStage('level-selector')}
            />
          </motion.div>
        ) : flowStage === 'level-selector' ? (
          <motion.div
            key="level-selector"
            data-ui-click
            className="w-full h-full flex justify-center"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={stageTransition}
          >
            <LevelSelectorHub
              husbands={husbands}
              levels={levelCards}
              initialHusbandId={caseConfig.husbandId}
              ongoingCaseId={state.ongoingSession?.caseId}
              level0Played={
                readLevel0Status() !== 'not_started' ||
                levelCards.some(card => card.isGuide && (card.bestStars ?? 0) > 0)
              }
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onSelectLevel={card => handleSelectLevelCard(card)}
            />
            <ConfirmDialog
              isOpen={pendingLevelCard !== null}
              title="Bỏ màn đang chơi dở?"
              message={`Màn ${state.ongoingSession?.levelNumber ?? ''} đang lưu ${state.ongoingSession?.taggedSuspects.length ?? 0} manh mối. Vào màn khác sẽ xóa toàn bộ.`}
              stayLabel="Giữ lại"
              confirmLabel="Vào màn khác"
              onStay={() => setPendingLevelCard(null)}
              onConfirm={() => {
                const card = pendingLevelCard;
                setPendingLevelCard(null);
                if (card) handleSelectLevelCard(card, true);
              }}
            />
          </motion.div>
        ) : flowStage === 'level-context' ? (
          <motion.div
            key="level-context"
            className="w-full h-full flex justify-center"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={stageTransition}
          >
            <LevelContextBriefing
              briefing={activeBriefing}
              mode="entry"
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onBack={() => setFlowStage('level-selector')}
              onStartInvestigation={() => {
                setLockscreenReturnStage('level-context');
                setFlowStage('phone-lockscreen');
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key={stageKey}
            className="w-full h-full flex justify-center"
            initial={prefersReducedMotion ? false : { scale: 0.99 }}
            animate={{ scale: 1 }}
            transition={stageTransition}
          >
            <PhoneShell
              key={`${caseConfig.caseId}:${state.appSessionId}`}
              deviceMetadata={caseConfig.deviceMetadata}
              activeAppId={activeAppId} activeAppDefinition={activeApp}
              activeUpperApps={upper} activeDockApps={dock}
              grayedOutAppIds={disabledAppIds}
              appBadgeCounts={appBadgeCounts}
              hintedAppId={hintedAppId(caseConfig, state.taggedSuspects, state.sixthSense)}
              notebookAddon={<SixthSenseButton
                caseConfig={caseConfig}
                tags={state.taggedSuspects}
                state={state.sixthSense}
                freePress={nextTutorialStep === 'sixth_sense' && !tutorialState.guideSkipped}
                onSpend={game.useSixthSense}
              />}
              systemAlertToast={state.systemAlertToast}
              onLaunchApp={launch} onReturnHome={returnHome}
              onGoToStartScreen={() => {
                game.parkOngoingSession();
                setOpenNotebookCase(null);
                setBriefingRecallOpen(false);
                setFlowStage('startup');
              }}
              onRestartLevel={() => {
                if (state.taggedSuspects.length > 0 || state.unlockedChallenges.size > 0) setRestartConfirmOpen(true);
                else replayLevel();
              }}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onLockPhone={() => setFlowStage('phone-lockscreen')}
              onOpenNotebook={() => setOpenNotebookCase(caseConfig.caseId)}
              onCloseNotebook={() => setOpenNotebookCase(null)}
              notebookOpen={notebookOpen}
              notebookEvidenceCount={state.taggedSuspects.length}
              notebookCaseNumber={caseConfig.levelNumber}
              onNotify={game.notify}
              isLocked={flowStage === 'phone-lockscreen'}
              lockscreenConfig={lockscreenConfig}
              currentStrikes={state.strikes}
              maxStrikes={caseConfig.allowedStrikes}
              onUnlockPhone={(targetAppId, targetThreadId) => {
                playSfx('unlock');
                setFlowStage('phone-home');
                // The tutorial starts on the home screen, so a Level 0 notification opens no app.
                if (isLevel0) return;
                if (targetAppId && targetThreadId) {
                  openThread(targetAppId as AppId, targetThreadId);
                } else if (targetAppId && enabledAppIds.has(targetAppId as AppId)) {
                  launch(targetAppId as AppId);
                }
              }}
              onLockscreenBack={() => setFlowStage(lockscreenReturnStage)}
              onLockscreenPasscodeFail={game.failChallenge}
              onControlCenterOpen={handleControlCenterOpen}
              onOpenBriefing={() => {
                playSfx('folder');
                setBriefingRecallOpen(true);
              }}
              onRequestLevelSelector={() => {
                // The save stays. The player is asked only if another level would replace it.
                game.parkOngoingSession();
                setOpenNotebookCase(null);
                setBriefingRecallOpen(false);
                setFlowStage('level-selector');
              }}
              hasBlockingOverlay={briefingRecallOpen || restartConfirmOpen || Boolean(pendingChallenge) || state.isCaught}
              renderLevelSelector={onClose => <LevelSelectorSheet levels={game.availableLevels()}
                activeLevelNumber={caseConfig.levelNumber} unlockedMaxLevel={state.playerProgress.unlockedLevel}
                starRatings={state.playerProgress.bestStarRatings}
                onSelectLevel={level => {
                  if (!game.selectLevel(level)) return;
                  if (level !== caseConfig.levelNumber) playSfx('folder');
                  onClose();
                }} onClose={onClose} />}
              overlays={<>
                <AnchoredOverlay key={caseConfig.caseId} open={notebookOpen} anchorSelector="[data-notebook-dock]"
                  label="Bảng bằng chứng" onClose={() => setOpenNotebookCase(null)}>
                <Suspense fallback={null}>
                <WifeNotebookModal
                  caseId={caseConfig.caseId}
                  caseTitle={caseTitle}
                  caseConfig={caseConfig}
                  knowledgeGraph={caseConfig.knowledgeGraph}
                  currentStrikes={state.strikes}
                  maxStrikes={caseConfig.allowedStrikes}
                  wifeHint={caseConfig.wifeHint
                    && caseConfig.allowedStrikes - state.strikes >= caseConfig.wifeHint.afterStrikesLost
                    && !state.unlockedChallenges.has(caseConfig.wifeHint.lockChallengeId)
                    ? caseConfig.wifeHint.text : undefined}
                  isMuted={isMuted}
                  onToggleMute={handleToggleMute}
                  getSourceApp={getSourceApp}
                  taggedSuspects={state.taggedSuspects}
                  isOpen={notebookOpen}
                  onClose={closeNotebook}
                  onReturnHome={() => {
                    setOpenNotebookCase(null);
                    returnHome();
                  }}
                  onNavigateToSource={navigateToSource}
                  onUpdateTaggedSuspects={game.updateTaggedSuspects}
                  onConfrontationActiveChange={isLevel0 ? setConfrontationActive : undefined}
                  onWonBeatsChange={isLevel0 ? handleWonBeatsChange : undefined}
                  onApplyConfrontationStrike={isLevel0 ? () => {} : game.applyConfrontationPenalty}
                  onCaught={game.catchInConfrontation}
                  hasNextLevel={game.hasNextLevel()}
                  onConfrontationVictory={(stars, wifeTitle) => {
                    game.recordConfrontationVerdict(stars, wifeTitle);
                    if (isLevel0) {
                      writeLevel0Status('completed');
                    }
                  }}
                  onEpilogue={setEpilogue}
                  onNextLevel={() => {
                    if (isLevel0) {
                      setOpenNotebookCase(null);
                      setLevelCompleted(true);
                      return;
                    }
                    setOpenNotebookCase(null);
                    if (game.forgiveAndAdvanceLevel()) {
                      introAudioPlayer.unlock();
                      setLockscreenReturnStage('level-context');
                      setFlowStage('level-context');
                    } else {
                      setFlowStage('level-selector');
                    }
                  }}
                />
                </Suspense>
                </AnchoredOverlay>
                <TutorialHintButton
                  visible={isLevel0 && flowStage === 'phone-home' && tutorialState.dismissedCurrentPopup
                    && nextTutorialStep !== null && !confrontationActive && !levelCompleted}
                  notebookOpen={notebookOpen}
                  onPress={() => {
                    if (nextTutorialStep) setTutorialState(prev => replayTutorialHint(prev, nextTutorialStep));
                  }}
                />
                <TutorialPopupGuide
                  step={tutorialState.activeStep}
                  visible={isLevel0 && flowStage === 'phone-home' && !tutorialState.dismissedCurrentPopup}
                  notebookOpen={notebookOpen}
                  onDismiss={() => setTutorialState(prev => dismissCurrentPopup(prev))}
                  onSkipGuide={() => setTutorialState(prev => skipTutorialGuide(prev))}
                  onEnterLevel1={() => {
                    setOpenNotebookCase(null);
                    setTutorialState(prev => dismissCurrentPopup(prev));
                    if (game.selectLevel(1)) {
                      setLockscreenReturnStage('level-context');
                      setFlowStage('level-context');
                    }
                  }}
                  onReplayLevel0={replayLevel}
                />
                <AnimatePresence>
                  {briefingRecallOpen && (
                    <LevelContextBriefing
                      key="recall-briefing"
                      briefing={activeBriefing}
                      mode="recall"
                      isMuted={isMuted}
                      onToggleMute={handleToggleMute}
                      onClose={() => setBriefingRecallOpen(false)}
                    />
                  )}
                </AnimatePresence>
                <ConfirmDialog
                  isOpen={restartConfirmOpen}
                  title={`Chơi lại Màn ${caseConfig.levelNumber}?`}
                  message="Mọi manh mối đã ghim và dây đã nối của màn này sẽ bị xóa."
                  stayLabel="Giữ lại"
                  confirmLabel="Chơi lại"
                  onStay={() => setRestartConfirmOpen(false)}
                  onConfirm={() => {
                    setRestartConfirmOpen(false);
                    replayLevel();
                  }}
                />
                {pendingChallenge && <SharedPinLockpad key={`${caseConfig.caseId}:${pendingChallenge.challenge.challengeId}`}
                  appName={pendingChallenge.appName}
                  clueAppName={getAppDefinition(pendingChallenge.challenge.clueSourceApp as AppId)?.displayName} targetChallengeId={pendingChallenge.challenge.challengeId}
                  expectedPin={pendingChallenge.challenge.expectedAnswer} currentStrikes={state.strikes}
                  maxStrikes={caseConfig.allowedStrikes} onSuccess={id => transition('sheet-out', () => game.solveChallenge(id))}
                  onFailStrike={game.failChallenge} onCancel={() => transition('sheet-out', game.cancelChallenge)} />}
                <CaughtGameOverModal
                  isOpen={state.isCaught}
                  husbandName={caseConfig.husband.shortName}
                  levelNumber={caseConfig.levelNumber}
                  maxStrikes={caseConfig.allowedStrikes}
                  reason={state.caughtReason}
                  onRestart={replayLevel}
                  onBackToLevels={() => {
                    setOpenNotebookCase(null);
                    void game.restart();
                    setFlowStage('level-selector');
                  }}
                />
              </>}
            >
              <PinnedEvidenceContext value={pinnedEvidence}>
              {Object.values(APP_REGISTRY).map(({ appId }) => <RetainedApp
                key={appId}
                appId={appId}
                active={activeAppId === appId}
                instanceKey={currentRoutes?.[appId]?.request}
                caseData={contexts[appId]}
                onTagSuspect={game.tag}
                onReturnHome={returnHome}
                onRequestUnlock={requestUnlock}
                onTryUnlock={game.tryUnlock}
                unlockedChallenges={state.unlockedChallenges}
                initialThreadId={currentRoutes?.[appId]?.threadId}
                onViewChange={isLevel0 ? viewChangeHandlers[appId as keyof typeof viewChangeHandlers] : undefined}
                onOpenMessages={openMessages}
              />)}
              </PinnedEvidenceContext>
            </PhoneShell>
          </motion.div>
        )}
        <EpilogueNotice notification={epilogue} onDone={clearEpilogue} />
    </div>
    </MotionConfig>
  );
}
