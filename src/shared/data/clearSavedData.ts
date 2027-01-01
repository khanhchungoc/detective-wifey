/**
 * Every localStorage key of the game starts with one of these. The origin may host other apps,
 * so only these keys are removed. A new key must use one of them.
 */
const GAME_KEY_PREFIXES = ['detective:', 'detective_'];

export function clearSavedData(storage: Storage = window.localStorage): void {
  Object.keys(storage)
    .filter(key => GAME_KEY_PREFIXES.some(prefix => key.startsWith(prefix)))
    .forEach(key => storage.removeItem(key));
}
