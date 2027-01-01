import type { TutorialStepId } from './types';

const launcher = (appId: string) => `[data-launch-app="${appId}"]`;
const boardCard = (nodeId: string) => `[data-node-id="${nodeId}"]`;

/**
 * What each step points at. A step that asks the player to find the clue has no target,
 * so the outline never gives the answer away.
 */
export const STEP_TARGETS: Partial<Record<TutorialStepId, readonly string[]>> = {
  open_control_center: ['[data-notification-swipe-hint]'],
  sixth_sense: ['[data-sixth-sense]'],
  open_messages: [launcher('messages')],
  find_contact: [launcher('phone')],
  pin_contact_note: ['.phone-notes-interactive'],
  open_notebook: ['[data-notebook-tab]'],
  connect_alias: [boardCard('node_alias_tung'), boardCard('node_bridge_phone_vy')],
  find_contradiction: [launcher('messages')],
  start_confrontation: ['.corkboard-control-dock button[aria-label^="Đối chất"]', '[data-notebook-tab]'],
};

/** Steps where the target stays bright and tappable while the card is open. The others dim the whole screen. */
export const SPOTLIGHT_STEPS: ReadonlySet<TutorialStepId> = new Set([
  'sixth_sense',
  'open_messages',
  'find_contact',
  'pin_contact_note',
  'open_notebook',
  'start_confrontation',
]);

/**
 * A style rule, not a measured overlay: the outline follows its element when the list
 * scrolls or the board pans, and also reaches an element that mounts later.
 */
export function targetOutlineCss(step: TutorialStepId): string | null {
  const targets = STEP_TARGETS[step];
  if (!targets) return null;
  return `${targets.join(',')}{outline:3px solid var(--game-amber);outline-offset:2px;border-radius:12px}`;
}
