import type {
  CaseConfig,
  ConfrontationBeatChoice,
  ConfrontationScript,
} from '../../shared/contracts/case-schema';
import type { BoardString, CaseKnowledgeGraph } from '../../shared/contracts/knowledge-graph';
import { evaluateBoard } from './evidenceEngine';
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
 * The questions the player can ask in one beat: only those about evidence on the board.
 * With no match, a wrong accusation borrows red herrings from the other beats, so the wife asks about the person
 * she accused. Otherwise the lead stays as a weak question: a run on the right track never loses its thread.
 */
export function getVisibleBeatChoices(
  script: ConfrontationScript,
  beatIndex: number,
  evidence: BoardEvidence,
): ConfrontationBeatChoice[] {
  const beatChoices = script.beats[beatIndex]?.choices ?? [];
  const relevant = beatChoices.filter(choice => isChoiceRelevant(choice, evidence));
  if (relevant.length > 0) return relevant;

  const borrowed = !evidence.isWrongSuspect ? [] : script.beats
    .filter((_, index) => index !== beatIndex)
    .flatMap(beat => beat.choices)
    .filter(choice => !isLeadChoice(choice) && isChoiceRelevant(choice, evidence));
  return borrowed.length > 0 ? borrowed : beatChoices.filter(isLeadChoice);
}
