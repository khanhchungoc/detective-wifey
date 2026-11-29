import type { Level0Status, TutorialProgressState, TutorialStepId } from './types';

export const TUTORIAL_STORAGE_KEY = 'detective:v1:level0_status';
export const TUTORIAL_STEP_DELAY_MS = 1500;

export interface Level0TutorialContext {
  activeAppId: string;
  notebookOpen: boolean;
  messagesThreadId: string | null;
  phoneTab: string;
  phoneContactId: string | null;
  photosDetailId: string | null;
  photosInfoOpen: boolean;
  hasMessagesPin: boolean;
  hasPhonePin: boolean;
  hasAlibiMessagePin: boolean;
  hasCafePhotoPin: boolean;
  aliasVerified: boolean;
  alibiVerified: boolean;
  confrontStarted: boolean;
  levelCompleted: boolean;
  goalDismissed: boolean;
}

export function resolveNextTutorialStep(ctx: Level0TutorialContext): TutorialStepId | null {
  if (ctx.levelCompleted) return 'complete';
  if (ctx.confrontStarted) return 'confrontation_rules';
  if (!ctx.goalDismissed) return null;

  if (!ctx.hasMessagesPin) {
    if (ctx.activeAppId !== 'messages') return 'open_messages';
    if (ctx.messagesThreadId !== 'thread_l0_001') return 'open_tung_thread';
    return 'pin_message';
  }

  if (!ctx.hasPhonePin) {
    if (ctx.activeAppId !== 'phone') return 'open_phone';
    if (ctx.phoneContactId === 'contact_l0_001') return 'pin_contact_note';
    if (ctx.phoneTab !== 'contacts') return 'open_contacts_tab';
    return 'open_contact_detail';
  }

  if (!ctx.aliasVerified) {
    if (!ctx.notebookOpen) return 'open_notebook';
    return 'connect_alias';
  }

  if (!ctx.hasAlibiMessagePin) {
    if (!ctx.notebookOpen && ctx.activeAppId === 'messages' && ctx.messagesThreadId === 'thread_l0_002') {
      return 'pin_alibi_message';
    }
    return 'open_wife_messages';
  }

  if (!ctx.hasCafePhotoPin) {
    if (ctx.activeAppId !== 'photos') return 'open_photos';
    if (ctx.photosDetailId !== 'photo_l0_001') return 'open_cafe_photo';
    if (!ctx.photosInfoOpen) return 'open_photo_info';
    return 'pin_photo_location';
  }

  if (!ctx.alibiVerified) return 'connect_alibi_pair';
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
