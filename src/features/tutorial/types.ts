export type TutorialStepId =
  | 'goal'
  | 'open_messages'
  | 'open_tung_thread'
  | 'pin_message'
  | 'open_phone'
  | 'open_contacts_tab'
  | 'open_contact_detail'
  | 'pin_contact_note'
  | 'open_notebook'
  | 'connect_alias'
  | 'open_wife_messages'
  | 'pin_alibi_message'
  | 'open_photos'
  | 'open_cafe_photo'
  | 'open_photo_info'
  | 'pin_photo_location'
  | 'connect_alibi_pair'
  | 'start_confrontation'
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
}
