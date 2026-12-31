import type { BoardString, CaseKnowledgeGraph } from '../../shared/contracts/knowledge-graph';

/** Strings that tie the first proof of each undeniable evidence, for the listed questions or all of them. */
export function solvedStrings(graph: CaseKnowledgeGraph, beatIds?: readonly string[]): BoardString[] {
  return graph.evidence
    .filter(item => item.strength === 'undeniable' && (!beatIds || beatIds.includes(item.beatId)))
    .flatMap(({ evidenceId, proofs: [proof] }) => proof.slice(1).map((nodeId, index) => ({
      edgeId: `${evidenceId}_${index}`, sourceNodeId: proof[index], targetNodeId: nodeId,
    })));
}
