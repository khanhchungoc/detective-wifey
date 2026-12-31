import type {
  CaseConfig,
  ConfrontationBeatChoice,
  ConfrontationMood,
  ConfrontationReply,
  ConfrontationScript,
  ConfrontationSlot,
  VerdictType,
} from '../../shared/contracts/case-schema';
import type { CaseKnowledgeGraph, BoardString } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';
import {
  hasConfrontationScript,
} from './confrontationScoring';
import { evaluateBoard } from './evidenceEngine';
import { getVisibleBeatChoices, isChoiceRelevant, isLeadChoice, type BoardEvidence } from './confrontationRelevance';

export { getSuspectsOnBoard } from './confrontationSuspects';
export type { SuspectOnBoard } from './confrontationSuspects';
export {
  hasConfrontationScript,
  isBeatChoiceSatisfied,
  getKeyConnectionProgress,
  calculateConfrontationPreflight,
  evaluateConfrontation,
} from './confrontationScoring';
export type {
  ClueInfo,
  VerifiedStringItem,
  ConvictionChanceLevel,
  ConvictionChance,
  ConfrontationPreflightInfo,
  ConfrontationEvaluationParams,
  ConfrontationEvaluationResult,
} from './confrontationScoring';

export type ConfrontationStepPhase =
  | 'opening'
  | 'beat'
  | 'failed'
  | 'ending'
  | 'resolved';

/** Why a run failed. The failed panel explains it without giving the answer. */
export type ConfrontationFailureCause = 'wrong_suspect' | 'red_herring' | 'missing_link';

export interface ActiveConfrontationChoice {
  choiceId: string;
  slot: ConfrontationSlot;
  wifeLine: string;
  /** Short card text; fall back to wifeLine when absent. */
  cardLabel?: string;
  wifeAudioId?: string;
  expectedHusbandAudioId?: string;
}

export interface ScriptedConfrontationParams {
  caseConfig: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  activeEdges: readonly BoardString[];
  placedNodes?: readonly PlacedNode[];
  accusedSuspectId?: string;
  currentStrikes: number;
}

export interface ScriptedConfrontationState {
  caseId: string;
  levelNumber: CaseConfig['levelNumber'];
  phase: ConfrontationStepPhase;
  husbandName: string;
  husbandMood: ConfrontationMood;
  husbandLine: string | null;
  lastWifeLine: string | null;
  lastWifeAudioId: string | null;
  lastHusbandAudioId: string | null;
  topic: string | null;
  beatIndex: number;
  totalBeats: number;
  currentStepIndex: number;
  totalSteps: number;
  verifiedBeatCount: number;
  hitSeq: number;
  choices: ActiveConfrontationChoice[];
  canAccuse: boolean;
  selectedEndingChoiceId: string | null;
  selectedEndingOutcome: 'divorce' | 'forgive' | null;
  verdict: VerdictType;
  stars: 0 | 3;
  wifeTitle?: string;
  narrativeRoast?: string;
  currentStrikes: number;
  newStrikesRemaining: number;
  isMaxStrikesReached: boolean;
  isSafePractice?: boolean;
  isWrongSuspect: boolean;
  failureCause?: ConfrontationFailureCause;
}

function resolveFailureCause(
  isWrongSuspect: boolean,
  choice: ConfrontationBeatChoice,
  matched: boolean,
): ConfrontationFailureCause {
  if (isWrongSuspect) return 'wrong_suspect';
  return choice.isLead && !matched ? 'missing_link' : 'red_herring';
}

function resolveIsWrongSuspect(
  caseConfig: CaseConfig,
  accusedSuspectId?: string,
  knowledgeGraph?: CaseKnowledgeGraph,
): boolean {
  if (!accusedSuspectId) return false;
  const culpritId = caseConfig.groundTruth.culpritSuspectId;
  let effectiveId = accusedSuspectId;
  if (knowledgeGraph) {
    const aliasNode = knowledgeGraph.nodes.find(
      n => n.nodeId === effectiveId || n.nodeId === `node_${effectiveId}`,
    );
    if (aliasNode?.unmasksToSuspectId?.includes(culpritId)) {
      effectiveId = culpritId;
    }
  }
  return (
    effectiveId !== culpritId &&
    !effectiveId.includes(culpritId) &&
    !culpritId.includes(effectiveId)
  );
}

function resolveVerdictWifeTitle(groundTruth: CaseConfig['groundTruth']): string {
  if (groundTruth.wifeTitle) return groundTruth.wifeTitle;
  if (groundTruth.verdict === 'innocent') return 'Vợ hiền thấu tình đạt lý';
  if (groundTruth.verdict === 'sugar_relationship') return 'Khắc tinh Sugar Mommy';
  return 'Nữ thám tử ghen tuông';
}

interface BeatChoiceDisplayContext {
  activeEdges: readonly BoardString[];
  knowledgeGraph?: CaseKnowledgeGraph;
  placedNodes?: readonly PlacedNode[];
  isWrongSuspect?: boolean;
}

export function resolveBeatChoicePresentation(
  choice: ConfrontationBeatChoice,
  beatId: string,
  context: BeatChoiceDisplayContext,
): {
  wifeLine: string;
  wifeAudioId: string;
  expectedHusbandAudioId: string;
  reply: ConfrontationReply<ConfrontationMood>;
  matched: boolean;
} {
  const { choiceId } = choice;
  const denial = {
    wifeLine: choice.wifeLine,
    wifeAudioId: `${choiceId}_wife`,
    expectedHusbandAudioId: `${choiceId}_husband_false`,
    reply: choice.onFalse,
    matched: false,
  };
  if (!choice.isLead) return denial;

  // A wrong accusation proves nothing, whatever the board holds.
  const board = context.isWrongSuspect
    ? undefined
    : evaluateBoard(context.knowledgeGraph, context.activeEdges, context.placedNodes);
  const win = board?.wonBeats.get(beatId);
  if (win) {
    const combined = win === 'combined' && choice.combinedWifeLine;
    return {
      wifeLine: combined || choice.wifeLine,
      wifeAudioId: combined ? `${choiceId}_wife_combined` : `${choiceId}_wife`,
      expectedHusbandAudioId: `${choiceId}_husband_true`,
      reply: choice.onTrue,
      matched: true,
    };
  }

  const denied = choice.deniedReplies?.find(reply => board?.provenIds.has(reply.evidenceId));
  return {
    ...denial,
    wifeLine: choice.unverifiedWifeLine ?? choice.wifeLine,
    wifeAudioId: choice.unverifiedWifeLine ? `${choiceId}_wife_unverified` : `${choiceId}_wife`,
    ...(denied ? { reply: denied, expectedHusbandAudioId: `${choiceId}_husband_denied_${denied.evidenceId}` } : {}),
  };
}

function toActiveChoices(
  items: ReadonlyArray<
    | ConfrontationBeatChoice
    | { choiceId: string; slot: ConfrontationSlot; wifeLine: string; cardLabel?: string }
  >,
  beat?: { beatId: string; context: BeatChoiceDisplayContext },
): ActiveConfrontationChoice[] {
  return items.map(item => {
    if (beat && 'onFalse' in item) {
      const presentation = resolveBeatChoicePresentation(item, beat.beatId, beat.context);
      return {
        choiceId: item.choiceId,
        slot: item.slot,
        wifeLine: presentation.wifeLine,
        cardLabel: item.cardLabel,
        wifeAudioId: presentation.wifeAudioId,
        expectedHusbandAudioId: presentation.expectedHusbandAudioId,
      };
    }
    return {
      choiceId: item.choiceId,
      slot: item.slot,
      wifeLine: item.wifeLine,
      cardLabel: item.cardLabel,
      wifeAudioId: `${item.choiceId}_wife`,
      expectedHusbandAudioId: `${item.choiceId}_husband`,
    };
  });
}

/** Cards and heading of one beat. The heading names the lead's clue, so it hides together with the lead. */
function presentBeat(
  script: ConfrontationScript,
  beatIndex: number,
  evidence: BoardEvidence,
  beatContext: BeatChoiceDisplayContext,
): Pick<ScriptedConfrontationState, 'topic' | 'choices'> {
  const visible = getVisibleBeatChoices(script, beatIndex, evidence);
  return {
    topic: visible.some(choice => isLeadChoice(choice) && isChoiceRelevant(choice, evidence))
      ? script.beats[beatIndex].topic
      : null,
    choices: toActiveChoices(visible, { beatId: script.beats[beatIndex].beatId, context: beatContext }),
  };
}

/**
 * Initializes a beat-by-beat scripted confrontation session if `caseConfig.confrontationScript` exists.
 * Returns null when absent so callers fall back safely to `evaluateConfrontation`.
 */
export function createScriptedConfrontation({
  caseConfig,
  knowledgeGraph,
  accusedSuspectId,
  currentStrikes,
}: ScriptedConfrontationParams): ScriptedConfrontationState | null {
  if (!hasConfrontationScript(caseConfig)) {
    return null;
  }

  const script = caseConfig.confrontationScript;
  const hasEnding = script.ending.length > 0;
  const totalSteps = 1 + script.beats.length + (hasEnding ? 1 : 0);
  const isWrongSuspect = resolveIsWrongSuspect(caseConfig, accusedSuspectId, knowledgeGraph);

  const isSafePractice = caseConfig.levelNumber === 0;

  return {
    caseId: caseConfig.caseId,
    levelNumber: caseConfig.levelNumber,
    phase: 'opening',
    husbandName: caseConfig.husband.shortName,
    husbandMood: 'confident',
    husbandLine: null,
    lastWifeLine: null,
    lastWifeAudioId: null,
    lastHusbandAudioId: null,
    topic: null,
    beatIndex: 0,
    totalBeats: script.beats.length,
    currentStepIndex: 0,
    totalSteps,
    verifiedBeatCount: 0,
    hitSeq: 0,
    choices: toActiveChoices(script.opening),
    canAccuse: false,
    selectedEndingChoiceId: null,
    selectedEndingOutcome: null,
    verdict: caseConfig.groundTruth.verdict,
    stars: 0,
    currentStrikes,
    newStrikesRemaining: currentStrikes,
    isMaxStrikesReached: false,
    isSafePractice,
    isWrongSuspect,
  };
}

/**
 * Pure state-machine transition for beat-by-beat interrogation.
 */
export function advanceScriptedConfrontation(
  state: ScriptedConfrontationState,
  choiceId: string,
  {
    caseConfig,
    knowledgeGraph,
    activeEdges,
    placedNodes,
  }: Omit<ScriptedConfrontationParams, 'currentStrikes'>,
): ScriptedConfrontationState {
  if (!hasConfrontationScript(caseConfig)) return state;
  const script = caseConfig.confrontationScript;
  const beatContext: BeatChoiceDisplayContext = {
    activeEdges,
    knowledgeGraph,
    placedNodes,
    isWrongSuspect: state.isWrongSuspect,
  };
  const evidence: BoardEvidence = {
    caseConfig, knowledgeGraph, activeEdges, placedNodes, isWrongSuspect: state.isWrongSuspect,
  };

  if (state.phase === 'opening') {
    const choice = script.opening.find(item => item.choiceId === choiceId);
    if (!choice) return state;
    const lastWifeAudioId = `${choice.choiceId}_wife`;
    const lastHusbandAudioId = `${choice.choiceId}_husband`;

    if (script.beats.length === 0) {
      const wifeTitle = resolveVerdictWifeTitle(caseConfig.groundTruth);
      if (script.ending.length > 0) {
        return {
          ...state,
          phase: 'ending',
          currentStepIndex: 1,
          lastWifeLine: choice.wifeLine,
          lastWifeAudioId,
          husbandLine: choice.husbandLine,
          lastHusbandAudioId,
          husbandMood: choice.husbandMood,
          choices: toActiveChoices(script.ending),
          canAccuse: true,
          wifeTitle,
          narrativeRoast: caseConfig.groundTruth.narrativeRoast,
        };
      }
      return {
        ...state,
        phase: 'resolved',
        currentStepIndex: 1,
        lastWifeLine: choice.wifeLine,
        lastWifeAudioId,
        husbandLine: choice.husbandLine,
        lastHusbandAudioId,
        husbandMood: choice.husbandMood,
        choices: [],
        canAccuse: true,
        stars: 3,
        wifeTitle,
        narrativeRoast: caseConfig.groundTruth.narrativeRoast,
      };
    }

    return {
      ...state,
      phase: 'beat',
      beatIndex: 0,
      currentStepIndex: 1,
      lastWifeLine: choice.wifeLine,
      lastWifeAudioId,
      husbandLine: choice.husbandLine,
      lastHusbandAudioId,
      husbandMood: choice.husbandMood,
      ...presentBeat(script, 0, evidence, beatContext),
      canAccuse: false,
    };
  }

  if (state.phase === 'beat') {
    const choice = getVisibleBeatChoices(script, state.beatIndex, evidence).find(item => item.choiceId === choiceId);
    if (!choice) return state;

    const presentation = resolveBeatChoicePresentation(choice, script.beats[state.beatIndex].beatId, beatContext);
    const spokenWifeLine = presentation.wifeLine;
    const lastWifeAudioId = presentation.wifeAudioId;

    if (!presentation.matched || !choice.onTrue) {
      const isSafePractice = state.isSafePractice ?? caseConfig.levelNumber === 0;
      const newStrikesRemaining = isSafePractice
        ? state.currentStrikes
        : Math.max(0, state.currentStrikes - 1);
      return {
        ...state,
        phase: 'failed',
        lastWifeLine: spokenWifeLine,
        lastWifeAudioId,
        husbandLine: presentation.reply.husbandLine,
        lastHusbandAudioId: presentation.expectedHusbandAudioId,
        husbandMood: presentation.reply.husbandMood,
        choices: [],
        canAccuse: false,
        stars: 0,
        newStrikesRemaining,
        isMaxStrikesReached: isSafePractice ? false : newStrikesRemaining === 0,
        isSafePractice,
        failureCause: resolveFailureCause(state.isWrongSuspect, choice, presentation.matched),
      };
    }

    const reply = choice.onTrue;
    const lastHusbandAudioId = presentation.expectedHusbandAudioId;
    const verifiedBeatCount = state.verifiedBeatCount + 1;
    const hitSeq = state.hitSeq + 1;
    const nextBeatIndex = state.beatIndex + 1;

    if (nextBeatIndex < script.beats.length) {
      return {
        ...state,
        phase: 'beat',
        beatIndex: nextBeatIndex,
        currentStepIndex: 1 + nextBeatIndex,
        verifiedBeatCount,
        hitSeq,
        lastWifeLine: spokenWifeLine,
        lastWifeAudioId,
        husbandLine: reply.husbandLine,
        lastHusbandAudioId,
        husbandMood: reply.husbandMood,
        ...presentBeat(script, nextBeatIndex, evidence, beatContext),
        canAccuse: false,
      };
    }

    const wifeTitle = resolveVerdictWifeTitle(caseConfig.groundTruth);
    if (script.ending.length > 0) {
      return {
        ...state,
        phase: 'ending',
        currentStepIndex: 1 + script.beats.length,
        verifiedBeatCount,
        hitSeq,
        lastWifeLine: spokenWifeLine,
        lastWifeAudioId,
        husbandLine: reply.husbandLine,
        lastHusbandAudioId,
        husbandMood: reply.husbandMood,
        topic: null,
        choices: toActiveChoices(script.ending),
        canAccuse: true,
        wifeTitle,
        narrativeRoast: caseConfig.groundTruth.narrativeRoast,
      };
    }

    return {
      ...state,
      phase: 'resolved',
      currentStepIndex: 1 + script.beats.length,
      verifiedBeatCount,
      hitSeq,
      lastWifeLine: spokenWifeLine,
      lastWifeAudioId,
      husbandLine: reply.husbandLine,
      lastHusbandAudioId,
      husbandMood: reply.husbandMood,
      topic: null,
      choices: [],
      canAccuse: true,
      stars: 3,
      wifeTitle,
      narrativeRoast: caseConfig.groundTruth.narrativeRoast,
    };
  }

  if (state.phase === 'ending') {
    const endingChoice = script.ending.find(item => item.choiceId === choiceId);
    if (!endingChoice) return state;
    const wifeTitle = state.wifeTitle ?? resolveVerdictWifeTitle(caseConfig.groundTruth);
    return {
      ...state,
      phase: 'resolved',
      selectedEndingChoiceId: endingChoice.choiceId,
      selectedEndingOutcome: endingChoice.outcome,
      hitSeq: state.hitSeq + 1,
      lastWifeLine: endingChoice.wifeLine,
      lastWifeAudioId: `${endingChoice.choiceId}_wife`,
      husbandLine: endingChoice.husbandLine,
      lastHusbandAudioId: `${endingChoice.choiceId}_husband`,
      husbandMood: endingChoice.husbandMood,
      choices: [],
      canAccuse: true,
      stars: 3,
      wifeTitle,
      narrativeRoast: caseConfig.groundTruth.narrativeRoast,
    };
  }

  return state;
}
