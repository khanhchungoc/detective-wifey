import type {
  CaseConfig,
  ConfrontationBeatChoice,
  ConfrontationScript,
} from '../../shared/contracts/case-schema';
import type { CaseGraphEdge, CaseKnowledgeGraph } from '../../shared/contracts/knowledge-graph';
import { isBeatChoiceSatisfied } from './confrontationScoring';
import { getSuspectsOnBoard } from './confrontationSuspects';
import type { PlacedNode } from './types';

export interface BoardEvidence {
  caseConfig: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  activeEdges: readonly CaseGraphEdge[];
  /** Cards on the board. Absent means "no board to filter by": every scripted choice stays visible. */
  placedNodes?: readonly PlacedNode[];
  isWrongSuspect?: boolean;
}

/** A lead is the question that can move the case forward; every other choice is a red herring. */
export function isLeadChoice(choice: ConfrontationBeatChoice): boolean {
  return Boolean(choice.requiredEdgeIds?.length);
}

/** Record, chat and card ids that make a choice relevant: the authored ones plus both ends of its links. */
function collectEvidenceIds(choice: ConfrontationBeatChoice, knowledgeGraph?: CaseKnowledgeGraph): Set<string> {
  const ids = new Set(choice.evidenceRefIds);
  const linkIds = new Set([...(choice.requiredEdgeIds ?? []), ...(choice.alternativeEdgeIds ?? [])]);
  for (const edge of knowledgeGraph?.edges ?? []) {
    if (!linkIds.has(edge.edgeId)) continue;
    for (const nodeId of [edge.sourceNodeId, edge.targetNodeId]) {
      ids.add(nodeId);
      const node = knowledgeGraph?.nodes.find(item => item.nodeId === nodeId);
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
  // A proven lead always counts, also when a shared phone number proves it without the canonical cards.
  if (isBeatChoiceSatisfied({ choice, activeEdges, knowledgeGraph })) return true;

  const evidenceIds = collectEvidenceIds(choice, knowledgeGraph);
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
