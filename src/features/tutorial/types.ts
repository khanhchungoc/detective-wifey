export type TutorialStepId =
  | 'goal'
  | 'open_control_center'
  | 'sixth_sense'
  | 'open_messages'
  | 'pin_message'
  | 'find_contact'
  | 'pin_contact_note'
  | 'open_notebook'
  | 'connect_alias'
  | 'find_contradiction'
  | 'start_confrontation'
  | 'wrong_clue'
  | 'confrontation_rules'
  | 'complete';

export type Level0Status = 'not_started' | 'skipped' | 'completed';

export interface TutorialProgressState {
  activeStep: TutorialStepId | null;
  dismissedCurrentPopup: boolean;
  guideSkipped: boolean;
  seenSteps: TutorialStepId[];
  completed: boolean;
}

export interface TutorialPopupGuideProps {
  step: TutorialStepId | null;
  visible: boolean;
  onDismiss: () => void;
  onSkipGuide: () => void;
  onEnterLevel1?: () => void;
  onReplayLevel0?: () => void;
  /** Adds "close the notebook first" to the steps that happen on the phone. */
  notebookOpen?: boolean;
}
