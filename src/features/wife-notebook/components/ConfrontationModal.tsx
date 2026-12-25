import React from 'react';
import type { EpilogueNotification } from '../../../shared/contracts/case-schema';
import '../notebook.css';
import './interrogation/interrogation.css';
import type { ProofCardsByEdge } from '../confrontationProof';
import type { ConfrontationEvaluationResult, ScriptedConfrontationState } from '../confrontationEngine';
import { LegacyConfrontation } from './interrogation/LegacyConfrontation';
import { ScriptedRoom } from './interrogation/ScriptedRoom';

export interface ConfrontationModalProps {
  isOpen: boolean;
  session?: ScriptedConfrontationState | null;
  evaluation?: ConfrontationEvaluationResult | null;
  /** Hook into the next level, shown once as a banner after the ending resolves. */
  epilogueNotification?: EpilogueNotification;
  maxStrikes: number;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onSelectChoice?: (choiceId: string) => void;
  onContinueInvestigation: () => void;
  onForgiveAndAdvance?: () => void;
  /** Leave out until the share card (US-017) exists: the button is hidden without it. */
  onShareRoastCard?: () => void;
  /** Evidence to lay on the table, keyed by the edge IDs in `choice.proofEdgeIds`. */
  proofCards?: ProofCardsByEdge;
  onClose: () => void;
}

/** Scripted interrogation room, or the plain verdict view for levels without a script. */
export const ConfrontationModal: React.FC<ConfrontationModalProps> = ({
  isOpen,
  session,
  evaluation,
  isMuted = false,
  onContinueInvestigation,
  onClose,
  ...rest
}) => {
  if (!isOpen) return null;

  const isLockedCaught = !session && Boolean(evaluation?.isMaxStrikesReached);
  const handleBack = () => {
    if (isLockedCaught) return;
    onContinueInvestigation();
    onClose();
  };

  if (session) {
    return <ScriptedRoom {...rest} session={session} isMuted={isMuted} onBack={handleBack} />;
  }
  if (!evaluation) return null;
  return (
    <LegacyConfrontation
      evaluation={evaluation}
      maxStrikes={rest.maxStrikes}
      onContinueInvestigation={onContinueInvestigation}
      onForgiveAndAdvance={rest.onForgiveAndAdvance}
      onShareRoastCard={rest.onShareRoastCard}
      onBack={handleBack}
    />
  );
};
