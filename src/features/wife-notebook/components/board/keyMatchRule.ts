/**
 * Links that became verified keys since the last look. `previous === null` means first mount,
 * so restored saves never stamp.
 */
export function findNewKeyEdgeIds(previous: ReadonlySet<string> | null, next: readonly string[]): string[] {
  return previous ? next.filter(id => !previous.has(id)) : [];
}
