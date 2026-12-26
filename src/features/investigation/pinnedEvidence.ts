import { createContext } from 'react';
import { removePinnedCard, removePinnedMessage, type TaggedSuspect } from './tagSuspect';

export interface PinnedEvidence {
  recordIds: ReadonlySet<string>;
  unpin: (recordId: string) => void;
}

/** Lets a clue show that it is already on the board, and be removed where it was found. */
export const PinnedEvidenceContext = createContext<PinnedEvidence>({ recordIds: new Set(), unpin: () => {} });

/** Record ids that are on the board now. A deleted message must not count, even if its card remains. */
export function pinnedRecordIds(suspects: readonly TaggedSuspect[]): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const suspect of suspects) {
    suspect.messages?.forEach(message => ids.add(message.recordId));
    if (suspect.conversationId) {
      if (suspect.isExplicitConversationPin) ids.add(suspect.conversationId);
    } else if (suspect.evidence) {
      ids.add(suspect.evidence.recordId);
    }
  }
  return ids;
}

/** Removes one clue. Other messages pinned from the same conversation stay on the board. */
export function unpinRecord(suspects: readonly TaggedSuspect[], recordId: string): TaggedSuspect[] {
  const withMessage = suspects.find(suspect => suspect.messages?.some(message => message.recordId === recordId));
  if (withMessage) return removePinnedMessage(suspects, withMessage.suspectId, recordId).suspects;
  const conversation = suspects.find(suspect => suspect.conversationId === recordId);
  if (conversation?.messages?.length) {
    return suspects.map(suspect => suspect === conversation ? { ...suspect, isExplicitConversationPin: false } : suspect);
  }
  return removePinnedCard(suspects, recordId).suspects;
}
