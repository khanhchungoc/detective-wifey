/** Every non-empty string stored under one of `keys`, at any depth. */
export function collectStrings(value: unknown, keys: readonly string[]): string[] {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) =>
    typeof item === 'string' ? (keys.includes(key) && item ? [item] : []) : collectStrings(item, keys));
}
