import type { Level0Status, TutorialProgressState, TutorialStepId } from './types';

export const TUTORIAL_STORAGE_KEY = 'detective:v1:level0_status';
export const TUTORIAL_STEP_DELAY_MS = 1500;

export interface Level0TutorialContext {
  activeAppId: string;
  notebookOpen: boolean;
  messagesThreadId: string | null;
  phoneContactId: string | null;
  hasMessagesPin: boolean;
  hasPhonePin: boolean;
  hasUnrelatedPin: boolean;
  aliasVerified: boolean;
  alibiVerified: boolean;
  /** True only while the confirm or confrontation screen is open. */
  confrontationActive: boolean;
  levelCompleted: boolean;
  goalDismissed: boolean;
  /** The player opened the pull-down menu before, now or in an earlier game. */
  controlCenterLearned: boolean;
  /** The player pressed the sixth sense button at least once. */
  sixthSenseTried: boolean;
}

export interface Level0PinnedTag {
  sourceApp: string;
  conversationId?: string;
  evidence?: { recordId?: string; conversationId?: string };
  messages?: readonly { recordId: string }[];
}

const MESSAGE_CLUE = /^(thread_l0_001|msg_l0_001_)/;
const PHONE_CLUE = /^(contact_l0_001|call_l0_001)$/;
/** The two clues of the second contradiction. Other messages of the wife's thread are wrong pins. */
const RELATED_CLUE = /^(msg_l0_002_05|photo_l0_001|photo_l0_007)$/;

export function deriveLevel0Pins(tags: readonly Level0PinnedTag[]) {
  const pins = { hasMessagesPin: false, hasPhonePin: false, hasUnrelatedPin: false };
  for (const tag of tags) {
    const ids = [
      tag.conversationId,
      tag.evidence?.recordId,
      tag.evidence?.conversationId,
      ...(tag.messages ?? []).map(message => message.recordId),
    ].filter((id): id is string => Boolean(id));
    const isMessage = ids.some(id => MESSAGE_CLUE.test(id));
    const isPhone = ids.some(id => PHONE_CLUE.test(id));
    pins.hasMessagesPin ||= isMessage;
    pins.hasPhonePin ||= isPhone;
    pins.hasUnrelatedPin ||= !isMessage && !isPhone && !ids.some(id => RELATED_CLUE.test(id));
  }
  return pins;
}

export function resolveNextTutorialStep(
  ctx: Level0TutorialContext,
  seenSteps: readonly TutorialStepId[] = [],
): TutorialStepId | null {
  if (ctx.levelCompleted) return 'complete';
  if (ctx.confrontationActive) return 'confrontation_rules';
  if (!ctx.goalDismissed) return null;

  const missingAliasPin = !ctx.hasMessagesPin || !ctx.hasPhonePin;
  if (ctx.hasUnrelatedPin && missingAliasPin && !seenSteps.includes('wrong_clue')) return 'wrong_clue';

  // A side tip at the start: only on the home screen, where its arrow shows, and only once.
  const atStart = ctx.activeAppId === 'home' && !ctx.notebookOpen && !ctx.hasMessagesPin && !ctx.hasPhonePin;
  if (atStart && !ctx.controlCenterLearned && !seenSteps.includes('open_control_center')) return 'open_control_center';

  if (atStart && !ctx.sixthSenseTried) return 'sixth_sense';

  if (!ctx.hasMessagesPin) {
    return ctx.activeAppId === 'messages' && ctx.messagesThreadId === 'thread_l0_001'
      ? 'pin_message'
      : 'open_messages';
  }
  if (!ctx.hasPhonePin) {
    return ctx.activeAppId === 'phone' && ctx.phoneContactId === 'contact_l0_001'
      ? 'pin_contact_note'
      : 'find_contact';
  }
  if (!ctx.aliasVerified) return ctx.notebookOpen ? 'connect_alias' : 'open_notebook';
  if (!ctx.alibiVerified) return 'find_contradiction';
  return 'start_confrontation';
}

const VALID_LEVEL0_STATUSES: ReadonlySet<string> = new Set<Level0Status>([
  'not_started',
  'skipped',
  'completed',
]);

export function createInitialTutorialState(): TutorialProgressState {
  return {
    activeStep: 'goal',
    dismissedCurrentPopup: false,
    guideSkipped: false,
    seenSteps: ['goal'],
    completed: false,
  };
}

export function dismissCurrentPopup(state: TutorialProgressState): TutorialProgressState {
  if (state.dismissedCurrentPopup) {
    return state;
  }
  return {
    ...state,
    dismissedCurrentPopup: true,
  };
}

export function skipTutorialGuide(state: TutorialProgressState): TutorialProgressState {
  return {
    ...state,
    guideSkipped: true,
    dismissedCurrentPopup: true,
  };
}

export function triggerTutorialStep(
  state: TutorialProgressState,
  step: TutorialStepId,
): TutorialProgressState {
  if (step === 'complete') {
    const nextSeen: TutorialStepId[] = state.seenSteps.includes('complete')
      ? state.seenSteps
      : [...state.seenSteps, 'complete'];
    return {
      ...state,
      activeStep: 'complete',
      dismissedCurrentPopup: false,
      seenSteps: nextSeen,
      completed: true,
    };
  }

  if (state.guideSkipped || state.seenSteps.includes(step)) {
    return state;
  }

  return {
    ...state,
    activeStep: step,
    dismissedCurrentPopup: false,
    seenSteps: [...state.seenSteps, step],
  };
}

/**
 * A reload keeps the pins but not the guide state. A saved pin proves the player already
 * passed the goal card, so the guide resumes without it.
 */
export function skipGoalWhenProgressed(
  state: TutorialProgressState,
  pins: ReturnType<typeof deriveLevel0Pins>,
): TutorialProgressState {
  const progressed = pins.hasMessagesPin || pins.hasPhonePin || pins.hasUnrelatedPin;
  return state.activeStep === 'goal' && progressed ? dismissCurrentPopup(state) : state;
}

/** Reopens a hint on request, even if it was already seen or the guide was skipped. */
export function replayTutorialHint(
  state: TutorialProgressState,
  step: TutorialStepId,
): TutorialProgressState {
  return {
    ...state,
    activeStep: step,
    dismissedCurrentPopup: false,
    guideSkipped: false,
    seenSteps: state.seenSteps.includes(step) ? state.seenSteps : [...state.seenSteps, step],
  };
}

export function readLevel0Status(): Level0Status {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return 'not_started';
    }
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw && VALID_LEVEL0_STATUSES.has(raw)) {
      return raw as Level0Status;
    }
    return 'not_started';
  } catch {
    return 'not_started';
  }
}

export function writeLevel0Status(status: Level0Status): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, status);
  } catch {
    // Ignore storage quota or private-browsing errors so gameplay continues cleanly.
  }
}
