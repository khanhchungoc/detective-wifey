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
  find_contradiction: [launcher('internet-messaging')],
  start_confrontation: ['.corkboard-control-dock button[aria-label^="Đối chất"]', '[data-notebook-tab]'],
};

/** Steps where the target stays bright and tappable while the card is open. The others dim the whole screen. */
export const SPOTLIGHT_STEPS: ReadonlySet<TutorialStepId> = new Set([
  'open_control_center',
  'sixth_sense',
  'open_messages',
  'find_contact',
  'pin_contact_note',
  'open_notebook',
  'start_confrontation',
]);

/** Steps whose card sits next to its target: the spotlight steps, and the board cards under a full dim. */
export const ANCHORED_STEPS: ReadonlySet<TutorialStepId> = new Set([...SPOTLIGHT_STEPS, 'connect_alias']);

/** Extra bright and tappable room, for a target too small to grab. The pull tab is 24px high. */
export const STEP_TAP_ROOM: Partial<Record<TutorialStepId, number>> = { open_control_center: 12 };

/**
 * A style rule, not a measured overlay: the outline follows its element when the list
 * scrolls or the board pans, and also reaches an element that mounts later.
 */
export function targetOutlineCss(step: TutorialStepId): string | null {
  const targets = STEP_TARGETS[step];
  if (!targets) return null;
  return `${targets.join(',')}{outline:3px solid var(--game-amber);outline-offset:2px;border-radius:12px}`;
}
