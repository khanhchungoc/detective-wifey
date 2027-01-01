import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlaySession, type PlaySessionDependencies } from './playSession';
import { loadCaseByLevel, getAvailableLevels } from '../case-runtime';
import { SessionWriter, LocalStorageAdapter, type ActiveSessionState, type GameStateRepository } from '../session';
import type { AppDefinition } from '../../shared/contracts/app-contracts';
import { useCaseFixtures } from '../../tests/helpers/caseFixtures';
import type { CaseConfig } from '../../shared/contracts/case-schema';

useCaseFixtures();

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function setup(config?: CaseConfig, overrides: Partial<PlaySessionDependencies> = {}) {
  let saved: ActiveSessionState | null = null;
  const repository: GameStateRepository = {
    getActiveSession: vi.fn(async () => saved),
    saveActiveSession: vi.fn(async value => { saved = structuredClone(value); }),
    clearActiveSession: vi.fn(async () => { saved = null; }),
    getPlayerProgress: vi.fn(async () => ({ schemaVersion: 3, unlockedHusbandId: 'husband_01',
      unlockedLevel: 1 as const, bestStarRatings: {}, earnedWifeTitles: [], audioMutePreference: false })),
    savePlayerProgress: vi.fn(async () => {}),
  };
  const dependencies: PlaySessionDependencies = {
    repository, loadCaseByLevel, getAvailableLevels, now: () => Date.now(),
    schedule: (callback, delay) => { const timer = setTimeout(callback, delay); return () => clearTimeout(timer); },
    getAppDefinition: appId => ({ appId, displayName: appId, component: () => null,
      icon: () => null, themeGradient: '', themeColor: '', isLocked: false }) satisfies AppDefinition,
    onCaught: vi.fn(), ...overrides,
  };
  return { game: new PlaySession(dependencies, config), dependencies, repository, saved: () => saved };
}

describe('play lifecycle', () => {
  it('retains app UI lifetime across Home and switches, and resets it on restart and level change', async () => {
    vi.useFakeTimers();
    const config = structuredClone(loadCaseByLevel(1));
    config.lockChallenges = [];
    const { game } = setup(config);
    const sessionId = game.getSnapshot().appSessionId;
    game.launch('messages');
    game.returnHome();
    game.launch('photos');
    expect(game.getSnapshot().appSessionId).toBe(sessionId);
    await game.restart();
    expect(game.getSnapshot().appSessionId).toBe(sessionId + 1);
    game.selectLevel(2);
    expect(game.getSnapshot().appSessionId).toBe(sessionId + 2);
    game.stop();
  });
  it('keeps different records for one person and deduplicates repeated source records', async () => {
    vi.useFakeTimers();
    const { game, saved } = setup();
    const source = { caseId: 'case_01', recordId: 'order_005', title: 'Đơn mua', snippet: 'Nội dung' };
    game.tag('Nguyễn Thị Thu Hương', 'banking', { ...source, recordId: 'transfer_01' });
    game.tag('Nguyễn Thị Thu Hương', 'ecommerce', source);
    game.tag('Nguyễn Thị Thu Hương', 'ecommerce', source);
    await vi.runAllTimersAsync();
    expect(saved()?.taggedSuspects.map(tag => tag.evidence?.recordId)).toEqual(['transfer_01', 'order_005']);
    game.stop();
  });

  it('keeps name-based tag compatibility and available source attribution through save/resume', async () => {
    vi.useFakeTimers();
    const { game, repository, saved } = setup();
    const source = { caseId: 'case_01', recordId: 'receipt-1', title: 'Hóa đơn', snippet: 'Nội dung được cấp' };
    game.tag('Tên trong dữ liệu', 'ecommerce', source);
    game.tag('Tên trong dữ liệu', 'banking');
    await vi.runAllTimersAsync();
    expect(saved()?.taggedSuspects).toHaveLength(1);
    expect(saved()?.taggedSuspects[0].evidence).toEqual(source);
    const resumed = setup(undefined, { repository }).game;
    await resumed.initialize();
    resumed.resume();
    expect(resumed.getSnapshot().taggedSuspects).toEqual(saved()?.taggedSuspects);
    game.stop(); resumed.stop();
  });

  it('returns app unlocks to the requested app and nested unlocks to the resource owner', () => {
    vi.useFakeTimers();
    const config = structuredClone(loadCaseByLevel(2));
    config.lockChallenges = [
      { challengeId: 'bank-app', targetType: 'app', targetId: 'banking', lockType: 'numeric_pin', expectedAnswer: '1234', clueSourceApp: 'email' },
      { challengeId: 'private-vault', targetType: 'vault', targetId: 'vault-resource', lockType: 'numeric_pin', expectedAnswer: '5678', clueSourceApp: 'email' },
    ];
    const { game } = setup(config);
    game.launch('banking');
    expect(game.getSnapshot().activeAppId).toBe('home');
    game.solveChallenge('bank-app');
    expect(game.getSnapshot().activeAppId).toBe('banking');
    game.requestUnlock('private-vault');
    game.solveChallenge('private-vault');
    expect(game.getSnapshot().activeAppId).toBe('banking');
    expect(game.getSnapshot().unlockedChallenges.has('private-vault')).toBe(true);
    game.stop();
  });

  it('opens a lock by typed code and charges nothing for a wrong one', () => {
    const { game } = setup();
    game.selectLevel(2);
    const lock = game.getSnapshot().caseConfig.lockChallenges[0];
    expect(game.tryUnlock(lock.challengeId, '0000')).toBe(false);
    expect(game.getSnapshot().strikes).toBe(4);
    expect(game.getSnapshot().unlockedChallenges.size).toBe(0);
    expect(game.tryUnlock(lock.challengeId, lock.expectedAnswer)).toBe(true);
    expect(game.getSnapshot().unlockedChallenges.has(lock.challengeId)).toBe(true);
    game.stop();
  });

  it('cancels an exhausted-strike callback when switching cases', async () => {
    vi.useFakeTimers();
    const { game, dependencies } = setup();
    for (let index = 0; index < 5; index++) game.failChallenge();
    game.selectLevel(2);
    await vi.runAllTimersAsync();
    expect(dependencies.onCaught).not.toHaveBeenCalled();
    expect(game.getSnapshot().caseConfig.caseId).toBe('case_02');
    expect(game.getSnapshot().strikes).toBe(4);
    game.stop();
  });

  it('sets isCaught to true on strike exhaustion, clears saved session, and resets on restart', async () => {
    vi.useFakeTimers();
    const { game, dependencies, repository } = setup();
    for (let index = 0; index < 5; index++) game.failChallenge();
    expect(game.getSnapshot().isCaught).toBe(false);
    expect(game.getSnapshot().caughtReason).toBeNull();

    await vi.runAllTimersAsync();
    expect(dependencies.onCaught).toHaveBeenCalledTimes(1);
    expect(game.getSnapshot().isCaught).toBe(true);
    expect(game.getSnapshot().caughtReason).toBe('passcode');
    expect(game.getSnapshot().strikes).toBe(0);
    expect(repository.clearActiveSession).toHaveBeenCalled();

    await game.restart();
    expect(game.getSnapshot().isCaught).toBe(false);
    expect(game.getSnapshot().caughtReason).toBeNull();
    expect(game.getSnapshot().strikes).toBe(5);
    game.stop();
  });

  it('keeps a life lost in a confrontation after a reload, and opens game over at 0 lives', async () => {
    const { game, saved } = setup();
    for (let index = 0; index < 5; index++) game.applyConfrontationPenalty();
    expect(game.getSnapshot().isCaught).toBe(false);
    game.parkOngoingSession();
    await vi.waitFor(() => expect(saved()?.suspicionStrikes).toBe(0));

    expect(game.resumeOngoing()).toBe(true);
    await vi.waitFor(() => expect(game.getSnapshot().isCaught).toBe(true));
    expect(game.getSnapshot().caughtReason).toBe('confrontation');
    game.stop();
  });

  it('closes the last released case without an error and removes its save', async () => {
    const { game, saved } = setup(undefined, {
      getAvailableLevels: husbandId => getAvailableLevels(husbandId).map(level => ({ ...level, comingSoon: level.levelNumber === 3 })),
    });
    expect(game.hasNextLevel()).toBe(true);
    expect(game.forgiveAndAdvanceLevel()).toBe(true);
    expect(game.getSnapshot().caseConfig.levelNumber).toBe(2);
    expect(game.hasNextLevel()).toBe(false);
    expect(game.forgiveAndAdvanceLevel()).toBe(false);
    expect(game.getSnapshot().caseConfig.levelNumber).toBe(2);
    expect(game.getSnapshot().systemAlertToast).toBeNull();
    await vi.waitFor(() => expect(saved()).toBeNull());
    game.stop();
  });

  it('does not restore a late storage read over a newly selected case', async () => {
    vi.useFakeTimers();
    let release!: (session: ActiveSessionState | null) => void;
    const { repository } = setup();
    repository.getActiveSession = () => new Promise(resolve => { release = resolve; });
    const { game } = setup(undefined, { repository });
    const initialization = game.initialize();
    game.selectLevel(2);
    release(null);
    await initialization;
    expect(game.getSnapshot().caseConfig.caseId).toBe('case_02');
    expect(game.getSnapshot().resumableSession).toBeNull();
    game.stop();
  });

  it('starts fresh and clears an unfinished save when a level is picked from the hub', async () => {
    vi.useFakeTimers();
    const { repository } = setup();
    const session: ActiveSessionState = {
      schemaVersion: 3, gameId: 'jealous_wife', caseId: 'case_01', levelNumber: 1, activeApp: 'home',
      suspicionStrikes: 3, taggedSuspects: [{ suspectId: 'tag_1', displayName: 'Khoa BE',
        sourceApp: 'internet-messaging', timestamp: 1 }], unlockedChallenges: [], elapsedSeconds: 0, lastSavedAt: 1,
    };
    repository.getActiveSession = vi.fn(async () => session);
    const { game } = setup(undefined, { repository });
    await game.initialize();
    expect(game.getSnapshot().ongoingSession?.caseId).toBe('case_01');
    game.selectLevel(1);
    await vi.runAllTimersAsync();
    expect(game.getSnapshot().ongoingSession).toBeNull();
    expect(game.getSnapshot().resumableSession).toBeNull();
    expect(game.getSnapshot().taggedSuspects).toHaveLength(0);
    expect(repository.clearActiveSession).toHaveBeenCalled();
    game.stop();
  });

  it('loads another husband using the active husband identity', () => {
    vi.useFakeTimers();
    const initial = { ...loadCaseByLevel(1), husbandId: 'fixture-husband' };
    const loader = vi.fn((level: number) => ({ ...loadCaseByLevel(level), husbandId: 'fixture-husband' }));
    const { game } = setup(initial, { loadCaseByLevel: loader });
    game.selectLevel(2);
    expect(loader).toHaveBeenCalledWith(2, 'fixture-husband');
    game.stop();
  });
});

describe('save compatibility and ordering', () => {
  it('orders an in-flight old save, reset, and new-case save without losing the new case', async () => {
    const { repository, saved } = setup();
    const originalSave = repository.saveActiveSession;
    let release!: () => void;
    repository.saveActiveSession = vi.fn(async value => {
      if (value.caseId === 'old-case') await new Promise<void>(resolve => { release = resolve; });
      await originalSave(value);
    });
    const writer = new SessionWriter(repository, 'jealous_wife');
    const snapshot = (caseId: string): ActiveSessionState => ({ schemaVersion: 3, gameId: 'jealous_wife',
      caseId, levelNumber: 1, activeApp: 'home', suspicionStrikes: 5, taggedSuspects: [],
      unlockedChallenges: [], elapsedSeconds: 0, lastSavedAt: 0 });
    const first = writer.save(snapshot('old-case'));
    await Promise.resolve();
    const skipped = writer.save(snapshot('queued-old-case'));
    const clear = writer.clear();
    const next = writer.save(snapshot('new-case'));
    release();
    await Promise.all([first, skipped, clear, next]);
    expect(repository.saveActiveSession).toHaveBeenCalledTimes(2);
    expect(saved()?.caseId).toBe('new-case');
  });

  it('retains the v1 keys, legacy aliases, and optional evidence without schema expansion', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value), removeItem: (key: string) => storage.delete(key) });
    const legacy: ActiveSessionState = { schemaVersion: 3, gameId: 'jealous_wife', caseId: 'case_01',
      levelNumber: 1, activeApp: 'internet-messaging', suspicionStrikes: 4,
      taggedSuspects: [{ suspectId: 'tag_10', displayName: 'Tên cũ', sourceApp: 'internet-messaging', timestamp: 10 }],
      unlockedChallenges: ['legacy-lock'], elapsedSeconds: 45, lastSavedAt: 10 };
    storage.set('detective:v3:jealous_wife:session', JSON.stringify(legacy));
    const repository = new LocalStorageAdapter();
    expect(await repository.getActiveSession('jealous_wife')).toEqual(legacy);
    await repository.saveActiveSession(legacy);
    expect(JSON.parse(storage.get('detective:v3:jealous_wife:session')!)).toMatchObject({ ...legacy, lastSavedAt: expect.any(Number) });
    expect((await repository.getActiveSession('jealous_wife'))?.taggedSuspects[0]).not.toHaveProperty('evidence');
  });

  it('clears saved corkboard state when restarting or switching levels via LocalStorageAdapter', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    });
    const repository = new LocalStorageAdapter();
    const { game } = setup(undefined, { repository });
    game.tag('Khoa BE', 'internet-messaging');
    await new Promise(resolve => setTimeout(resolve, 0));
    storage.set('detective:v3:case_01:corkboard_state', JSON.stringify({
      placedNodes: [{ nodeId: 'node_alias_01', label: 'Khoa BE', x: 0, y: 0 }],
      edges: [{ edgeId: 'edge_order_name', sourceNodeId: 'a', targetNodeId: 'b' }],
    }));

    await game.restart();
    expect(storage.has('detective:v3:case_01:corkboard_state')).toBe(false);

    storage.set('detective:v3:case_02:corkboard_state', JSON.stringify({ placedNodes: [], edges: [{ edgeId: 'stale' }] }));
    game.selectLevel(2);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(storage.has('detective:v3:case_02:corkboard_state')).toBe(false);
    game.stop();
  });

  it('exposes ongoingSession for a saved level-2 game and restores it directly via resumeOngoing', async () => {
    const savedLevel2: ActiveSessionState = {
      schemaVersion: 3,
      gameId: 'jealous_wife',
      caseId: 'case_02',
      levelNumber: 2,
      activeApp: 'messages',
      suspicionStrikes: 2,
      taggedSuspects: [
        { suspectId: 'tag_2', displayName: 'Bí Ẩn', sourceApp: 'messages', timestamp: 200 },
      ],
      unlockedChallenges: ['lock_2'],
      elapsedSeconds: 120,
      lastSavedAt: 200,
    };
    const { game, repository } = setup();
    await repository.saveActiveSession(savedLevel2);
    await game.initialize();

    expect(game.getSnapshot().ongoingSession?.caseId).toBe('case_02');
    expect(game.getSnapshot().ongoingSession?.levelNumber).toBe(2);
    expect(game.resumeOngoing()).toBe(true);
    expect(game.getSnapshot().caseConfig.caseId).toBe('case_02');
    expect(game.getSnapshot().activeAppId).toBe('messages');
    expect(game.getSnapshot().strikes).toBe(2);
    expect(game.getSnapshot().taggedSuspects).toHaveLength(1);
    expect(game.getSnapshot().ongoingSession).toBeNull();
    expect(game.getSnapshot().resumableSession).toBeNull();
    game.stop();
  });

  it('parks the active session for the start screen and restores it via resumeOngoing', async () => {
    const { game, saved } = setup();
    game.launch('messages');
    game.tag('Khoa BE', 'internet-messaging');
    game.parkOngoingSession();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(game.getSnapshot().ongoingSession?.caseId).toBe('case_01');
    expect(game.getSnapshot().ongoingSession?.activeApp).toBe('messages');
    expect(game.getSnapshot().ongoingSession?.taggedSuspects).toHaveLength(1);
    expect(saved()?.caseId).toBe('case_01');

    expect(game.resumeOngoing()).toBe(true);
    expect(game.getSnapshot().activeAppId).toBe('messages');
    expect(game.getSnapshot().taggedSuspects).toHaveLength(1);
    game.stop();
  });

  it('toggles and persists audioMutePreference via toggleAudioMute', async () => {
    const { game, repository } = setup();
    await game.initialize();
    expect(game.getSnapshot().playerProgress.audioMutePreference).toBe(false);

    expect(game.toggleAudioMute()).toBe(true);
    expect(game.getSnapshot().playerProgress.audioMutePreference).toBe(true);
    expect(repository.savePlayerProgress).toHaveBeenCalledWith(
      expect.objectContaining({ audioMutePreference: true }),
    );

    expect(game.toggleAudioMute()).toBe(false);
    expect(game.getSnapshot().playerProgress.audioMutePreference).toBe(false);
    game.stop();
  });
});

describe('sixth sense in the session', () => {
  it('keeps spent uses and cooldown through a reload, and clears them on replay', async () => {
    vi.useFakeTimers();
    const { game, repository } = setup(loadCaseByLevel(0));
    game.useSixthSense('node_record_zola_tung');
    const spent = game.getSnapshot().sixthSense;
    expect(spent).toMatchObject({ used: 1, targetNodeId: 'node_record_zola_tung', history: ['node_record_zola_tung'] });
    await vi.runAllTimersAsync();

    const reloaded = setup(loadCaseByLevel(0), { repository }).game;
    await reloaded.initialize();
    expect(reloaded.resumeOngoing()).toBe(true);
    expect(reloaded.getSnapshot().sixthSense).toEqual(spent);

    await reloaded.restart();
    expect(reloaded.getSnapshot().sixthSense).toEqual({ used: 0, cooldownUntil: 0 });
    game.useSixthSense('node_record_zola_tung', true);
    game.selectLevel(0);
    expect(game.getSnapshot().sixthSense).toEqual({ used: 0, cooldownUntil: 0 });
    game.stop(); reloaded.stop();
  });

  it('marks the case solved on a verdict', () => {
    vi.useFakeTimers();
    const { game } = setup(loadCaseByLevel(0));
    game.recordConfrontationVerdict(3);
    expect(game.getSnapshot().sixthSense.solved).toBe(true);
    game.stop();
  });
});
