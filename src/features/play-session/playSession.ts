import { SAVE_VERSION } from '../../shared/data/saveVersion';
import type { AppDefinition, AppId } from '../../shared/contracts/app-contracts';
import type { CaseConfig, LevelMetadata, LockChallenge, SixthSenseState } from '../../shared/contracts/case-schema';
import { NEW_SIXTH_SENSE, spendSixthSense } from '../sixth-sense';
import type { EvidenceSource } from '../../shared/contracts/evidence';
import { tagSuspect, normalizeTaggedSuspects, removePinnedMessage, removePinnedCard, restorePinnedEvidence, type TaggedSuspect, type PinnedMessageItem } from '../investigation';
import { findAppChallenge } from '../locks';
import { applyStrike } from '../suspicion';
import { SessionWriter, type ActiveSessionState, type GameStateRepository, type PlayerProgress } from '../session';

export type CaughtReason = 'confrontation' | 'passcode';

export interface PlaySessionDependencies {
  repository: GameStateRepository;
  loadCaseByLevel: (level: number, husbandId?: string) => CaseConfig;
  getAvailableLevels: (husbandId: string) => LevelMetadata[];
  getAppDefinition: (appId: AppId) => AppDefinition | undefined;
  now: () => number;
  schedule: (callback: () => void, delay: number) => () => void;
  onCaught: () => void;
}

export interface PendingChallenge {
  challenge: LockChallenge;
  ownerApp: AppId;
  appName: string;
}

export interface PlaySessionState {
  appSessionId: number;
  caseConfig: CaseConfig;
  activeAppId: AppId | 'home';
  unlockedChallenges: Set<string>;
  strikes: number;
  taggedSuspects: ActiveSessionState['taggedSuspects'];
  playerProgress: PlayerProgress;
  pendingChallenge: PendingChallenge | null;
  resumableSession: ActiveSessionState | null;
  ongoingSession: ActiveSessionState | null;
  systemAlertToast: string | null;
  isCaught: boolean;
  caughtReason: CaughtReason | null;
  sixthSense: SixthSenseState;
}

/** Coordinates existing gameplay rules independently of React, shell, and concrete storage. */
export class PlaySession {
  private state: PlaySessionState;
  private listeners = new Set<() => void>();
  private writer: SessionWriter;
  private revision = 0;
  private initialization = 0;
  private cancelToast?: () => void;
  private cancelFailure?: () => void;
  /** Unfinished save loaded at startup, offered again when the player picks its level. */
  private savedSession: ActiveSessionState | null = null;

  constructor(private dependencies: PlaySessionDependencies, initialCase?: CaseConfig) {
    const caseConfig = initialCase ?? dependencies.loadCaseByLevel(1);
    this.writer = new SessionWriter(dependencies.repository, 'jealous_wife');
    this.state = {
      appSessionId: 0, caseConfig, activeAppId: 'home', unlockedChallenges: new Set(),
      strikes: caseConfig.allowedStrikes, taggedSuspects: [], pendingChallenge: null,
      resumableSession: null, ongoingSession: null, systemAlertToast: null, isCaught: false, caughtReason: null,
      sixthSense: NEW_SIXTH_SENSE,
      playerProgress: {
        schemaVersion: SAVE_VERSION, unlockedHusbandId: 'husband_01', unlockedLevel: 1,
        bestStarRatings: {}, earnedWifeTitles: [], audioMutePreference: false,
      },
    };
  }

  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  async initialize(): Promise<void> {
    const initialization = ++this.initialization;
    const revision = this.revision;
    try {
      const [playerProgress, session] = await Promise.all([
        this.dependencies.repository.getPlayerProgress(),
        this.dependencies.repository.getActiveSession('jealous_wife'),
      ]);
      if (initialization !== this.initialization || revision !== this.revision) return;
      const normalizedSession = session ? {
        ...session,
        taggedSuspects: normalizeTaggedSuspects(session.taggedSuspects || []),
      } : null;
      this.savedSession = normalizedSession;
      this.update({
        playerProgress,
        ongoingSession: this.savedSession,
        resumableSession:
          this.savedSession?.caseId === this.state.caseConfig.caseId ? this.savedSession : null,
      });
    } catch {
      if (initialization === this.initialization && revision === this.revision) this.notify('Chưa tải được');
    }
  }

  stop = () => {
    this.initialization++;
    this.cancelToast?.();
    this.cancelFailure?.();
  };

  availableLevels = () => this.dependencies.getAvailableLevels(this.state.caseConfig.husbandId);

  notify = (message: string, durationMs = 3000) => {
    this.cancelToast?.();
    this.update({ systemAlertToast: message });
    this.cancelToast = this.dependencies.schedule(() => this.update({ systemAlertToast: null }), durationMs);
  };

  returnHome = () => { this.revision++; this.update({ activeAppId: 'home' }); };
  cancelChallenge = () => this.update({ pendingChallenge: null });

  resume = () => {
    const session = this.state.resumableSession;
    if (!session) return;
    this.savedSession = null;
    this.revision++;
    const normalizedTags = normalizeTaggedSuspects(session.taggedSuspects || []);
    this.update({ strikes: session.suspicionStrikes, taggedSuspects: normalizedTags,
      unlockedChallenges: new Set(session.unlockedChallenges), activeAppId: session.activeApp,
      resumableSession: null, ongoingSession: null, isCaught: false, caughtReason: null,
      sixthSense: session.sixthSense ?? NEW_SIXTH_SENSE });
    this.save();
    this.notify('Đã khôi phục');
    this.catchInConfrontation();
  };

  resumeOngoing = (): boolean => {
    const session = this.savedSession ?? this.state.resumableSession;
    if (!session) return false;
    try {
      const targetCase = session.caseId === this.state.caseConfig.caseId
        ? this.state.caseConfig
        : this.dependencies.loadCaseByLevel(session.levelNumber, this.state.caseConfig.husbandId);
      this.savedSession = null;
      this.revision++;
      const normalizedTags = normalizeTaggedSuspects(session.taggedSuspects || []);
      this.update({
        appSessionId: this.state.appSessionId + 1,
        caseConfig: targetCase,
        strikes: session.suspicionStrikes,
        taggedSuspects: normalizedTags,
        unlockedChallenges: new Set(session.unlockedChallenges),
        activeAppId: session.activeApp,
        pendingChallenge: null,
        resumableSession: null,
        ongoingSession: null,
        isCaught: false,
        caughtReason: null,
        sixthSense: session.sixthSense ?? NEW_SIXTH_SENSE,
      });
      this.save();
      this.notify('Đã khôi phục');
      this.catchInConfrontation();
      return true;
    } catch {
      this.notify('Chưa tải được');
      return false;
    }
  };

  restart = async () => {
    const caseId = this.state.caseConfig.caseId;
    this.savedSession = null;
    this.reset(this.state.caseConfig);
    const revision = this.revision;
    const level = this.state.caseConfig.levelNumber;
    await this.clearSavedSession(caseId);
    if (revision === this.revision) this.notify(`Chơi lại Màn ${level}`);
  };

  selectLevel = (level: number): boolean => {
    try {
      const next = this.dependencies.loadCaseByLevel(level, this.state.caseConfig.husbandId);
      // Selecting a level from the hub starts fresh; continuing an ongoing save is handled on the start screen.
      this.savedSession = null;
      this.reset(next);
      void this.clearSavedSession(next.caseId);
      return true;
    } catch {
      this.notify('Chưa tải được');
      return false;
    }
  };

  tag = (name: string, appId: AppId, evidence?: EvidenceSource) => {
    const result = tagSuspect(this.state.taggedSuspects, name, appId, this.dependencies.now(), evidence);
    if (result.added) {
      this.revision++;
      this.update({ taggedSuspects: result.suspects });
      this.save();
    }
    this.notify(result.added ? 'Đã ghim' : 'Đã ghim rồi', 2000);
  };

  /** Saves the lost life at once, so a reload cannot refund it. The player reads the result before game over. */
  applyConfrontationPenalty = () => {
    this.revision++;
    this.update({ strikes: applyStrike(this.state.strikes) });
    this.save();
  };

  catchInConfrontation = () => {
    if (this.state.strikes === 0) this.triggerCaught('confrontation');
  };

  /** Spends one hint on a new target. The guided press of the tutorial is free. */
  useSixthSense = (targetNodeId: string, free = false) => {
    this.revision++;
    this.update({ sixthSense: spendSixthSense(this.state.sixthSense, targetNodeId, this.dependencies.now(), free) });
    this.save();
  };

  recordConfrontationVerdict = (stars: 1 | 2 | 3, wifeTitle?: string) => {
    this.revision++;
    this.update({ sixthSense: { ...this.state.sixthSense, solved: true } });
    this.save();
    const caseId = this.state.caseConfig.caseId;
    const progress = this.state.playerProgress;
    const currentBest = progress.bestStarRatings[caseId] ?? 0;
    const nextBest = Math.max(currentBest, stars) as 1 | 2 | 3;
    const currentLevel = this.state.caseConfig.levelNumber;
    const nextUnlockedLevel = Math.max(
      progress.unlockedLevel,
      Math.min(3, currentLevel + 1),
    ) as 1 | 2 | 3;

    const titles = [...progress.earnedWifeTitles];
    if (wifeTitle && !titles.includes(wifeTitle)) {
      titles.push(wifeTitle);
    }

    const updatedProgress: PlayerProgress = {
      ...progress,
      unlockedLevel: nextUnlockedLevel,
      bestStarRatings: {
        ...progress.bestStarRatings,
        [caseId]: nextBest,
      },
      earnedWifeTitles: titles,
    };

    this.update({ playerProgress: updatedProgress });
    void this.dependencies.repository.savePlayerProgress(updatedProgress).catch(() => {
      this.notify('Chưa lưu được');
    });
  };

  hasNextLevel = (): boolean =>
    this.availableLevels().some(level =>
      level.levelNumber === this.state.caseConfig.levelNumber + 1 && !level.comingSoon);

  /** Closes the solved case. Returns false when no next level is released yet. */
  forgiveAndAdvanceLevel = (): boolean => {
    if (this.hasNextLevel()) return this.selectLevel(this.state.caseConfig.levelNumber + 1);
    this.savedSession = null;
    this.reset(this.state.caseConfig);
    void this.clearSavedSession(this.state.caseConfig.caseId);
    return false;
  };

  toggleAudioMute = (): boolean => {
    const nextMuted = !this.state.playerProgress.audioMutePreference;
    const updatedProgress: PlayerProgress = {
      ...this.state.playerProgress,
      audioMutePreference: nextMuted,
    };
    this.update({ playerProgress: updatedProgress });
    void this.dependencies.repository.savePlayerProgress(updatedProgress).catch(() => {
      this.notify('Chưa lưu được');
    });
    return nextMuted;
  };

  removeEvidence = (targetId: string, messageRecordId?: string) => {
    let result: { suspects: TaggedSuspect[]; removedMessage?: PinnedMessageItem; removedCard?: TaggedSuspect };
    if (messageRecordId) {
      result = removePinnedMessage(this.state.taggedSuspects, targetId, messageRecordId);
    } else {
      result = removePinnedCard(this.state.taggedSuspects, targetId);
    }
    this.revision++;
    this.update({ taggedSuspects: result.suspects });
    this.save();
    return result;
  };

  restoreEvidence = (restored: { card?: TaggedSuspect; message?: PinnedMessageItem; targetSuspectId?: string }) => {
    const updated = restorePinnedEvidence(this.state.taggedSuspects, restored);
    this.revision++;
    this.update({ taggedSuspects: updated });
    this.save();
  };

  updateTaggedSuspects = (suspects: TaggedSuspect[]) => {
    this.revision++;
    const normalized = normalizeTaggedSuspects(suspects);
    this.update({ taggedSuspects: normalized });
    this.save();
  };

  launch = (appId: AppId) => {
    const definition = this.dependencies.getAppDefinition(appId);
    if (!definition) {
      this.notify('Lỗi, thử lại');
      return;
    }
    const challenge = findAppChallenge(this.state.caseConfig.lockChallenges, appId);
    if (challenge && !this.state.unlockedChallenges.has(challenge.challengeId)) {
      this.update({ pendingChallenge: { challenge, ownerApp: appId, appName: definition.displayName } });
      return;
    }
    this.revision++;
    this.update({ activeAppId: appId });
    this.save();
  };

  requestUnlock = (challengeId: string) => {
    const ownerApp = this.state.activeAppId;
    if (ownerApp === 'home') return;
    const challenge = this.state.caseConfig.lockChallenges.find(item => item.challengeId === challengeId);
    if (!challenge) return;
    this.update({ pendingChallenge: { challenge, ownerApp,
      appName: this.dependencies.getAppDefinition(ownerApp)?.displayName || 'Thư mục' } });
  };

  solveChallenge = (challengeId: string) => {
    const pending = this.state.pendingChallenge;
    if (!pending || pending.challenge.challengeId !== challengeId) return;
    const unlocked = new Set(this.state.unlockedChallenges).add(challengeId);
    this.revision++;
    this.update({ unlockedChallenges: unlocked, pendingChallenge: null, activeAppId: pending.ownerApp });
    this.save();
    this.notify('Đã mở khóa');
  };

  /** Solves a lock with a typed code, for locks without a PIN pad. A wrong code costs nothing. */
  tryUnlock = (challengeId: string, code: string): boolean => {
    const challenge = this.state.caseConfig.lockChallenges.find(item => item.challengeId === challengeId);
    if (!challenge || challenge.expectedAnswer !== code) return false;
    if (this.state.unlockedChallenges.has(challengeId)) return true;
    this.revision++;
    this.update({ unlockedChallenges: new Set(this.state.unlockedChallenges).add(challengeId) });
    this.save();
    this.notify('Đã mở khóa');
    return true;
  };

  failChallenge = () => {
    this.revision++;
    const strikes = applyStrike(this.state.strikes);
    this.update({ strikes });
    this.save();
    if (strikes === 0) {
      this.triggerCaught('passcode');
    }
  };

  private triggerCaught(reason: CaughtReason) {
    if (this.state.isCaught) return;
    this.cancelFailure?.();
    this.cancelFailure = this.dependencies.schedule(() => {
      if (this.state.isCaught) return;
      this.revision++;
      this.update({ isCaught: true, caughtReason: reason, pendingChallenge: null });
      void this.clearSavedSession(this.state.caseConfig.caseId);
      this.dependencies.onCaught();
    }, 500);
  }

  private reset(caseConfig: CaseConfig) {
    this.revision++;
    this.initialization++;
    this.cancelFailure?.();
    this.cancelToast?.();
    this.update({ appSessionId: this.state.appSessionId + 1, caseConfig, activeAppId: 'home', strikes: caseConfig.allowedStrikes,
      taggedSuspects: [], unlockedChallenges: new Set(), pendingChallenge: null,
      resumableSession: null, ongoingSession: null, systemAlertToast: null, isCaught: false, caughtReason: null,
      sixthSense: NEW_SIXTH_SENSE });
  }

  /** Snapshots and persists the active level so returning to the start screen offers "Tiếp tục". */
  parkOngoingSession = () => {
    const snapshot = this.buildSessionSnapshot();
    this.savedSession = snapshot;
    this.update({ ongoingSession: snapshot, resumableSession: snapshot });
    void this.writer.save(snapshot).catch(() => this.notify('Chưa lưu được'));
  };

  private buildSessionSnapshot(): ActiveSessionState {
    const state = this.state;
    return {
      schemaVersion: SAVE_VERSION, gameId: 'jealous_wife', caseId: state.caseConfig.caseId,
      levelNumber: state.caseConfig.levelNumber, activeApp: state.activeAppId,
      suspicionStrikes: state.strikes, taggedSuspects: state.taggedSuspects,
      unlockedChallenges: [...state.unlockedChallenges], elapsedSeconds: 0,
      lastSavedAt: this.dependencies.now(), sixthSense: state.sixthSense,
    };
  }

  private save() {
    // New progress replaces the startup save, so it must not be offered again.
    this.savedSession = null;
    const snapshot = this.buildSessionSnapshot();
    void this.writer.save(snapshot).catch(() => this.notify('Chưa lưu được'));
  }

  private clearSavedSession(caseId?: string) {
    return this.writer.clear(caseId).catch(() => this.notify('Chưa xóa được'));
  }

  private update(patch: Partial<PlaySessionState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(listener => listener());
  }
}
