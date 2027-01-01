import type {
  CaseConfig,
  ConfrontationBeatChoice,
  ConfrontationScript,
} from '../../shared/contracts/case-schema';
import type { BoardString, CaseKnowledgeGraph } from '../../shared/contracts/knowledge-graph';
import { evaluateBoard, getCardNodeIds, getStringId } from './evidenceEngine';
import { getSuspectsOnBoard } from './confrontationSuspects';
import type { PlacedNode } from './types';

export interface BoardEvidence {
  caseConfig: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  activeEdges: readonly BoardString[];
  /** Cards on the board. Absent means "no board to filter by": every scripted choice stays visible. */
  placedNodes?: readonly PlacedNode[];
  isWrongSuspect?: boolean;
}

/** A lead is the question that can move the case forward; every other choice is a red herring. */
export function isLeadChoice(choice: ConfrontationBeatChoice): boolean {
  return Boolean(choice.isLead);
}

const findBeatId = (caseConfig: CaseConfig, choice: ConfrontationBeatChoice) =>
  caseConfig.confrontationScript?.beats.find(beat =>
    beat.choices.some(item => item.choiceId === choice.choiceId))?.beatId;

/** Evidence that can change this lead's answer: what wins the beat and what it has its own denial for. */
function findAnsweredEvidence(choice: ConfrontationBeatChoice, beatId: string, knowledgeGraph: CaseKnowledgeGraph) {
  const answered = new Set([
    ...(knowledgeGraph.combinedEvidence ?? []).filter(pair => pair.beatId === beatId).flatMap(pair => pair.evidenceIds),
    ...(choice.deniedReplies?.map(reply => reply.evidenceId) ?? []),
  ]);
  return knowledgeGraph.evidence.filter(evidence => evidence.beatId === beatId &&
    (evidence.strength === 'undeniable' || answered.has(evidence.evidenceId)));
}

/** Record, chat and card ids that make a choice relevant: the authored ones plus the cards of its evidence. */
function collectEvidenceIds(
  choice: ConfrontationBeatChoice,
  beatId: string | undefined,
  knowledgeGraph?: CaseKnowledgeGraph,
): Set<string> {
  const ids = new Set(choice.evidenceRefIds);
  if (!choice.isLead || !beatId || !knowledgeGraph) return ids;
  for (const evidence of findAnsweredEvidence(choice, beatId, knowledgeGraph)) {
    for (const nodeId of evidence.proofs.flat()) {
      ids.add(nodeId);
      const node = knowledgeGraph.nodes.find(item => item.nodeId === nodeId);
      if (node?.recordRefId) ids.add(node.recordRefId);
      node?.alternateRecordRefIds?.forEach(ref => ids.add(ref));
    }
  }
  return ids;
}

/** True when the board holds at least one card about this question. */
export function isChoiceRelevant(choice: ConfrontationBeatChoice, evidence: BoardEvidence): boolean {
  const { caseConfig, knowledgeGraph, activeEdges, placedNodes } = evidence;
  if (!placedNodes) return true;
  const beatId = findBeatId(caseConfig, choice);
  // A proven lead always counts, also when a shared phone number proves it without the canonical cards.
  if (choice.isLead && beatId) {
    const board = evaluateBoard(knowledgeGraph, activeEdges, placedNodes);
    if (board.wonBeats.has(beatId) ||
      choice.deniedReplies?.some(reply => board.provenIds.has(reply.evidenceId))) return true;
  }

  const evidenceIds = collectEvidenceIds(choice, beatId, knowledgeGraph);
  const isPinned = placedNodes.some(node =>
    [node.nodeId, node.recordRefId, node.conversationId, ...(node.messages ?? []).map(message => message.recordId)]
      .some(id => id !== undefined && evidenceIds.has(id)),
  );
  if (isPinned) return true;

  return Boolean(choice.aboutSuspectId) && getSuspectsOnBoard({
    placedNodes: [...placedNodes],
    caseConfig,
    knowledgeGraph,
    edges: [...activeEdges],
  }).some(suspect => suspect.id === choice.aboutSuspectId);
}

/**
 * True when the pinned cards already hold every node of one proof of this beat, strings or not.
 * With `strength`, asks instead whether stringing the pinned cards would prove evidence of that strength, so a
 * proof that only a string completes (an order and a call with the same number) counts too.
 */
export function hasProofCards(
  beatId: string,
  { knowledgeGraph, placedNodes = [] }: Pick<BoardEvidence, 'knowledgeGraph' | 'placedNodes'>,
  strength?: 'undeniable',
): boolean {
  if (!knowledgeGraph) return false;
  const inBeat = knowledgeGraph.evidence.filter(evidence => evidence.beatId === beatId);
  if (strength) {
    const everyString = placedNodes.flatMap((a, index) => placedNodes.slice(index + 1).map(b => ({
      edgeId: getStringId(a.nodeId, b.nodeId),
      sourceNodeId: a.nodeId,
      targetNodeId: b.nodeId,
      relationship: 'bridges_identity' as const,
    })));
    const { provenIds } = evaluateBoard(knowledgeGraph, everyString, placedNodes);
    return inBeat.some(evidence => evidence.strength === strength && provenIds.has(evidence.evidenceId));
  }
  const nodeIds = new Set(placedNodes.flatMap(card => getCardNodeIds(knowledgeGraph, card.nodeId, placedNodes)));
  return inBeat.some(evidence => evidence.proofs.some(proof => proof.every(nodeId => nodeIds.has(nodeId))));
}

const MAX_GRADED_CARDS = 3;

/**
 * Graded beat: the lead always shows, then relevant red herrings, then weak questions in what is left.
 * While the lead is not won, at most one red herring shows and the longer weak question always stays.
 */
function getGradedChoices(
  beatId: string,
  beatChoices: ConfrontationBeatChoice[],
  evidence: BoardEvidence,
): ConfrontationBeatChoice[] {
  const board = evaluateBoard(evidence.knowledgeGraph, evidence.activeEdges, evidence.placedNodes);
  const deniable = evidence.knowledgeGraph?.evidence.some(item =>
    item.beatId === beatId && item.strength === 'deniable' && board.provenIds.has(item.evidenceId));
  const won = board.wonBeats.has(beatId);
  const weakCount = won ? 0 : deniable ? 1 : 2;
  const herrings = beatChoices.filter(choice => !choice.isLead && !choice.isWeak && isChoiceRelevant(choice, evidence));
  const longestWeakFirst = beatChoices.filter(choice => choice.isWeak)
    .sort((a, b) => b.wifeLine.length - a.wifeLine.length);
  return [
    ...beatChoices.filter(isLeadChoice),
    ...herrings.slice(0, won ? herrings.length : 1),
    ...longestWeakFirst.slice(0, weakCount),
  ].slice(0, MAX_GRADED_CARDS);
}

/**
 * The questions the player can ask in one beat: only those about evidence on the board.
 * With no match, a wrong accusation borrows red herrings from the other beats, so the wife asks about the person
 * she accused. Otherwise the lead stays as a weak question: a run on the right track never loses its thread.
 * A graded beat (its lead has unlinkedWifeLine) follows getGradedChoices instead.
 */
export function getVisibleBeatChoices(
  script: ConfrontationScript,
  beatIndex: number,
  evidence: BoardEvidence,
): ConfrontationBeatChoice[] {
  const beatChoices = script.beats[beatIndex]?.choices ?? [];
  if (!evidence.isWrongSuspect && beatChoices.some(choice => choice.unlinkedWifeLine)) {
    return getGradedChoices(script.beats[beatIndex].beatId, beatChoices, evidence);
  }
  const relevant = beatChoices.filter(choice => !choice.isWeak && isChoiceRelevant(choice, evidence));
  if (relevant.length > 0) return relevant;

  const borrowed = !evidence.isWrongSuspect ? [] : script.beats
    .filter((_, index) => index !== beatIndex)
    .flatMap(beat => beat.choices)
    .filter(choice => !isLeadChoice(choice) && !choice.isWeak && isChoiceRelevant(choice, evidence));
  return borrowed.length > 0 ? borrowed : beatChoices.filter(isLeadChoice);
}
