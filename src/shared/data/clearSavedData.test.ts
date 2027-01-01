import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageAdapter } from '../../features/session/localStorageAdapter';
import type { ActiveSessionState } from '../../features/session/types';
import { writeLevel0Status } from '../../features/tutorial/tutorialState';
import { persistCorkboard } from '../../features/wife-notebook/corkboardState';
import { NOTIFICATION_HINT_KEY } from '../../shell/components/ControlCenter';
import { clearSavedData } from './clearSavedData';

/** Like the browser's Storage: Object.keys lists the saved keys only. */
class FakeStorage {
  [key: string]: unknown;
  getItem(key: string): string | null {
    return Object.prototype.hasOwnProperty.call(this, key) ? String(this[key]) : null;
  }
  setItem(key: string, value: string): void {
    this[key] = value;
  }
  removeItem(key: string): void {
    delete this[key];
  }
}

afterEach(() => vi.unstubAllGlobals());

describe('clearSavedData', () => {
  it('removes every key the game writes and keeps keys of other apps', async () => {
    const storage = new FakeStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', { localStorage: storage });

    const adapter = new LocalStorageAdapter();
    await adapter.saveActiveSession({ gameId: 'jealous_wife', caseId: 'case_01' } as ActiveSessionState);
    await adapter.savePlayerProgress({ unlockedLevel: 3 });
    persistCorkboard('case_01', [], []);
    writeLevel0Status('completed');
    storage.setItem(NOTIFICATION_HINT_KEY, '1');
    // Written by keys that have no exported constant: notebook tab position and the old save format.
    storage.setItem('detective:v2:notebook_tab_position', '0.5');
    storage.setItem('detective:v2:jealous_wife:progress', '{}');
    storage.setItem('other-app:settings', 'keep');
    expect(Object.keys(storage)).toHaveLength(8);

    clearSavedData(storage as unknown as Storage);

    expect(Object.keys(storage)).toEqual(['other-app:settings']);
  });
});
