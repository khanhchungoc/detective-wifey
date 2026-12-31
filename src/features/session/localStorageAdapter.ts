import { SAVE_VERSION } from '../../shared/data/saveVersion';
import type { ActiveSessionState, PlayerProgress, GameStateRepository } from './types';
const DEFAULT_GAME_ID = 'jealous_wife';

const STORAGE_KEYS = {
  session: (gameId: string) => `detective:v${SAVE_VERSION}:${gameId}:session`,
  progress: `detective:v${SAVE_VERSION}:${DEFAULT_GAME_ID}:progress`,
  corkboard: (caseId: string) => `detective:v${SAVE_VERSION}:${caseId || 'case_01'}:corkboard_state`,
};

/** Progress saved before the levels were renumbered. Sessions and corkboards of that time are not read. */
const LEGACY_PROGRESS_KEY = `detective:v2:${DEFAULT_GAME_ID}:progress`;

/** Keeps what the player earned: the old Level 2 (`case_02`) is now `case_03`. */
function upgradeProgress(progress: PlayerProgress): PlayerProgress {
  if (progress.schemaVersion !== 2) return progress;
  const { case_02: stars, ...rest } = progress.bestStarRatings ?? {};
  return {
    ...progress,
    schemaVersion: SAVE_VERSION,
    bestStarRatings: stars ? { ...rest, case_03: stars } : rest,
  };
}

/**
 * Client-Side LocalStorage Adapter for GameStateRepository (Phase 1 MVP).
 * Fully decoupled and Promise-based for seamless Phase 2 Cloud BaaS swap.
 */
export class LocalStorageAdapter implements GameStateRepository {
  async getActiveSession(gameId: string = DEFAULT_GAME_ID): Promise<ActiveSessionState | null> {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.session(gameId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as ActiveSessionState;
      if (!parsed || parsed.schemaVersion !== SAVE_VERSION || !parsed.caseId) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async saveActiveSession(session: ActiveSessionState): Promise<void> {
    try {
      const payload: ActiveSessionState = {
        ...session,
        schemaVersion: SAVE_VERSION,
        lastSavedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEYS.session(session.gameId || DEFAULT_GAME_ID), JSON.stringify(payload));
    } catch (e) {
      console.warn('[LocalStorageAdapter] Failed to save session:', e);
    }
  }

  async clearActiveSession(gameId: string = DEFAULT_GAME_ID, caseId?: string): Promise<void> {
    try {
      const existing = caseId ? null : await this.getActiveSession(gameId);
      const resolvedCaseId = caseId || existing?.caseId;
      localStorage.removeItem(STORAGE_KEYS.session(gameId));
      if (resolvedCaseId) {
        localStorage.removeItem(STORAGE_KEYS.corkboard(resolvedCaseId));
      }
    } catch (e) {
      console.warn('[LocalStorageAdapter] Failed to clear session:', e);
    }
  }

  async getPlayerProgress(): Promise<PlayerProgress> {
    const defaultProgress: PlayerProgress = {
      schemaVersion: SAVE_VERSION,
      unlockedHusbandId: 'husband_01',
      unlockedLevel: 1,
      bestStarRatings: {},
      earnedWifeTitles: [],
      audioMutePreference: false,
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEYS.progress);
      if (raw) return { ...defaultProgress, ...(JSON.parse(raw) as PlayerProgress) };
      // One time only: once the current key exists, the old one is never read again.
      const legacy = localStorage.getItem(LEGACY_PROGRESS_KEY);
      if (!legacy) return defaultProgress;
      const upgraded = { ...defaultProgress, ...upgradeProgress(JSON.parse(legacy) as PlayerProgress) };
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(upgraded));
      return upgraded;
    } catch {
      return defaultProgress;
    }
  }

  async savePlayerProgress(progress: Partial<PlayerProgress>): Promise<void> {
    try {
      const current = await this.getPlayerProgress();
      const updated: PlayerProgress = {
        ...current,
        ...progress,
        schemaVersion: SAVE_VERSION,
      };
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(updated));
    } catch (e) {
      console.warn('[LocalStorageAdapter] Failed to save progress:', e);
    }
  }

  async exportSaveCode(gameId: string = DEFAULT_GAME_ID): Promise<string> {
    const session = await this.getActiveSession(gameId);
    const progress = await this.getPlayerProgress();
    const data = { session, progress };
    return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  }

  async importSaveCode(saveCode: string): Promise<boolean> {
    try {
      const decoded = decodeURIComponent(escape(atob(saveCode)));
      const parsed = JSON.parse(decoded);
      if (parsed.session?.schemaVersion === SAVE_VERSION) {
        await this.saveActiveSession(parsed.session);
      }
      if (parsed.progress) {
        await this.savePlayerProgress(upgradeProgress(parsed.progress));
      }
      return true;
    } catch {
      return false;
    }
  }
}


