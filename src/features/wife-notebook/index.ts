export { WifeNotebookModal } from './WifeNotebookModal';
export type { WifeNotebookModalProps } from './WifeNotebookModal';
export { CorkboardCanvas } from './components/CorkboardCanvas';
export { MiniMapRadar } from './components/MiniMapRadar';
export { ConfrontationModal } from './components/ConfrontationModal';
export type { ConfrontationModalProps } from './components/ConfrontationModal';
export {
  ConfrontationAudioPlayer,
  confrontationAudioPlayer,
  hasConfrontationAudioManifest,
  buildTextProgressTable,
  buildSpeechEnvelopeFromSamples,
  buildEstimatedSpeechEnvelope,
  getSpeechProgressAtTime,
  computeRevealedCharCount,
} from './confrontationAudio';
export type {
  ConfrontationAudioClipMeta,
  SpeechEnvelope,
  TextProgressTable,
  ActiveAudioPlayback,
} from './confrontationAudio';
export { ConfrontationConfirmModal } from './components/ConfrontationConfirmModal';
export type { ConfrontationConfirmModalProps } from './components/ConfrontationConfirmModal';
export { HusbandCharacterImage, HUSBAND_COMIC_ASSETS } from './components/HusbandCharacterImage';
export type { HusbandMood, HusbandCharacterImageProps } from './components/HusbandCharacterImage';
export { NOTEBOOK_MEDIA } from './notebookMedia';
export { useCorkboardGestures } from './useCorkboardGestures';
export {
  autoArrangeNodes,
  placeNewNodesBelow,
  CORKBOARD_COLUMNS_X,
  CORKBOARD_ROW_HEIGHT,
  CORKBOARD_VERTICAL_GAP,
  clampZoom,
  calculateClueCardsCenter,
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  MIN_ZOOM,
  MAX_ZOOM,
} from './graphEngine';
export {
  createEdgeBetweenNodes,
  evaluateBoard,
  evaluateUnmaskedSuspects,
  getKeyConnectionProgress,
} from './evidenceEngine';
export type { BoardEvaluation, EvidenceGroup, BeatWin } from './evidenceEngine';
export {
  evaluateConfrontation,
  calculateConfrontationPreflight,
  getSuspectsOnBoard,
  hasConfrontationScript,
  isBeatChoiceSatisfied,
  createScriptedConfrontation,
  advanceScriptedConfrontation,
} from './confrontationEngine';
export type {
  ConfrontationEvaluationParams,
  ConfrontationEvaluationResult,
  ConfrontationPreflightInfo,
  ClueInfo,
  VerifiedStringItem,
  ConvictionChance,
  ConvictionChanceLevel,
  SuspectOnBoard,
  ConfrontationStepPhase,
  ActiveConfrontationChoice,
  ScriptedConfrontationParams,
  ScriptedConfrontationState,
} from './confrontationEngine';
export type {
  PlacedNode,
  CorkboardViewport,
  PairingState,
  WifeNotebookState,
} from './types';
