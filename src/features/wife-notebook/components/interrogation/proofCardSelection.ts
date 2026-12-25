import type { ProofCard, ProofCardsByEdge } from '../../confrontationProof';

const MAX_TABLE_CARDS = 2;

/** The cards to lay on the table for one verified lead: unique by node, at most two. */
export function selectTableCards(
  edgeIds: readonly string[] | undefined,
  proofCards: ProofCardsByEdge | undefined,
): ProofCard[] {
  const unique = new Map<string, ProofCard>();
  for (const edgeId of edgeIds ?? []) {
    for (const card of proofCards?.[edgeId] ?? []) unique.set(card.nodeId, card);
  }
  return [...unique.values()].slice(0, MAX_TABLE_CARDS);
}
