import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  evaluateConfrontation,
  calculateConfrontationPreflight,
  getSuspectsOnBoard,
  hasConfrontationScript,
  createScriptedConfrontation,
  advanceScriptedConfrontation,
  type ConfrontationEvaluationResult,
  type ConfrontationPreflightInfo,
  type ScriptedConfrontationState,
} from './confrontationEngine';
import { playSfx, preloadSfx } from '../../shared/audio/gameAudio';
import type { PlacedNode, TaggedEvidenceItem } from './types';
import type { CaseKnowledgeGraph, BoardString } from '../../shared/contracts/knowledge-graph';
import type { CaseConfig, EpilogueNotification } from '../../shared/contracts/case-schema';

const ACCUSATION_MS = 3400;
export const STAR_AFTER_WIN_MS = 6000;

interface UseConfrontationFlowParams {
  caseId?: string;
  caseConfig?: CaseConfig;
  knowledgeGraph: CaseKnowledgeGraph;
  placedNodes: PlacedNode[];
  edges: BoardString[];
  taggedSuspects?: TaggedEvidenceItem[];
  unmaskedSuspectIds: string[];
  currentStrikes?: number;
  maxStrikes?: number;
  onClose: () => void;
  onApplyConfrontationStrike?: () => void;
  onConfrontationVictory?: (stars: 1 | 2 | 3, wifeTitle?: string) => void;
  onEpilogue?: (notification: EpilogueNotification) => void;
  onNextLevel?: () => void;
  onCaught?: () => void;
}

export function useConfrontationFlow({
  caseId,
  caseConfig,
  knowledgeGraph,
  placedNodes,
  edges,
  taggedSuspects,
  unmaskedSuspectIds,
  currentStrikes,
  maxStrikes,
  onClose,
  onApplyConfrontationStrike,
  onConfrontationVictory,
  onEpilogue,
  onNextLevel,
  onCaught,
}: UseConfrontationFlowParams) {
  const [isConfirmingConfrontation, setIsConfirmingConfrontation] = useState(false);
  const [confrontationPreflight, setConfrontationPreflight] = useState<ConfrontationPreflightInfo | null>(null);
  const [selectedConfrontationSuspectId, setSelectedConfrontationSuspectId] = useState<string | null>(null);
  const [isConfronting, setIsConfronting] = useState(false);
  const [confrontationEvaluation, setConfrontationEvaluation] = useState<ConfrontationEvaluationResult | null>(null);
  const [scriptedConfrontation, setScriptedConfrontation] = useState<ScriptedConfrontationState | null>(null);
  const scriptedPenaltyAppliedRef = useRef(false);
  const scriptedVictoryRecordedRef = useRef(false);
  const caughtRef = useRef(false);

  // The life is saved as soon as the run fails, so a reload cannot refund it. The ref charges once.
  useEffect(() => {
    if (scriptedConfrontation?.phase !== 'failed' || scriptedConfrontation.isSafePractice) return;
    if (scriptedConfrontation.failureCause === 'unlinked') return;
    if (scriptedPenaltyAppliedRef.current) return;
    scriptedPenaltyAppliedRef.current = true;
    onApplyConfrontationStrike?.();
  }, [scriptedConfrontation, onApplyConfrontationStrike]);

  const confirmPreflight = useMemo(() => confrontationPreflight && {
    ...confrontationPreflight,
    strikesLeft: currentStrikes,
    maxStrikes,
    needsStrings: edges.length === 0 && placedNodes.length > 1,
  }, [confrontationPreflight, currentStrikes, maxStrikes, edges, placedNodes]);

  // All suspects placed or tagged on the corkboard (only needed when confirming confrontation)
  const suspectsOnBoard = useMemo(() => {
    if (!isConfirmingConfrontation) return [];
    return getSuspectsOnBoard({
      placedNodes,
      taggedSuspects,
      caseConfig,
      knowledgeGraph,
      edges,
      unmaskedSuspectIds,
    });
  }, [isConfirmingConfrontation, placedNodes, taggedSuspects, caseConfig, knowledgeGraph, edges, unmaskedSuspectIds]);

  const handleOpenConfrontation = useCallback(() => {
    const resolvedConfig = caseConfig;
    if (!resolvedConfig) return;

    // Reset selected suspect on open so user can pick from list on Step 1
    setSelectedConfrontationSuspectId(null);

    const preflight = calculateConfrontationPreflight({
      caseConfig: resolvedConfig,
      knowledgeGraph,
      activeEdges: edges,
      placedNodes,
      taggedSuspects,
      totalClues: 10,
    });

    setConfrontationPreflight(preflight);
    setIsConfirmingConfrontation(true);
    preloadSfx('accusation', 'wrong', 'win', 'lose', 'star');
  }, [caseConfig, edges, knowledgeGraph, placedNodes, taggedSuspects]);

  const handleSelectConfrontationSuspect = useCallback((suspectId: string | null) => {
    setSelectedConfrontationSuspectId(suspectId);
    const resolvedConfig = caseConfig;
    if (!resolvedConfig) return;

    const preflight = calculateConfrontationPreflight({
      caseConfig: resolvedConfig,
      knowledgeGraph,
      activeEdges: edges,
      placedNodes,
      taggedSuspects,
      accusedSuspectId: suspectId ?? undefined,
      totalClues: 10,
    });

    setConfrontationPreflight(preflight);
  }, [caseConfig, edges, knowledgeGraph, placedNodes, taggedSuspects]);

  const handleExecuteConfrontation = useCallback((confirmedSuspectId?: string) => {
    const targetSuspectId = confirmedSuspectId || selectedConfrontationSuspectId;
    if (!targetSuspectId || !suspectsOnBoard.some(suspect => suspect.id === targetSuspectId)) return;
    setIsConfirmingConfrontation(false);
    const resolvedConfig = caseConfig;
    if (!resolvedConfig) return;
    const activeStrikes = currentStrikes ?? (maxStrikes || 5);
    playSfx('accusation');

    if (hasConfrontationScript(resolvedConfig)) {
      scriptedPenaltyAppliedRef.current = false;
      caughtRef.current = false;
      scriptedVictoryRecordedRef.current = false;
      const initialSession = createScriptedConfrontation({
        caseConfig: resolvedConfig,
        knowledgeGraph,
        activeEdges: edges,
        placedNodes,
        accusedSuspectId: targetSuspectId,
        currentStrikes: activeStrikes,
      });
      setConfrontationEvaluation(null);
      setScriptedConfrontation(initialSession);
      setIsConfronting(true);
      return;
    }

    const evalResult = evaluateConfrontation({
      caseConfig: resolvedConfig,
      knowledgeGraph,
      activeEdges: edges,
      unmaskedSuspectIds,
      currentStrikes: activeStrikes,
      accusedSuspectId: targetSuspectId,
      placedNodes,
      taggedSuspects,
      totalClues: 10,
    });

    setScriptedConfrontation(null);
    setConfrontationEvaluation(evalResult);
    setIsConfronting(true);

    // A level without a script has its verdict at once, so the outcome sound waits for the accusation.
    if (evalResult.stars === 0) {
      playSfx(evalResult.isMaxStrikesReached ? 'lose' : 'wrong', ACCUSATION_MS);
      onApplyConfrontationStrike?.();
      if (evalResult.isMaxStrikesReached) {
        onCaught?.();
        onClose();
      }
    } else {
      playSfx('win', ACCUSATION_MS);
      playSfx('star', ACCUSATION_MS + STAR_AFTER_WIN_MS);
      onConfrontationVictory?.(evalResult.stars, evalResult.wifeTitle);
    }
  }, [
    caseConfig,
    caseId,
    currentStrikes,
    edges,
    knowledgeGraph,
    maxStrikes,
    onApplyConfrontationStrike,
    onCaught,
    onClose,
    onConfrontationVictory,
    placedNodes,
    selectedConfrontationSuspectId,
    suspectsOnBoard,
    taggedSuspects,
    unmaskedSuspectIds,
  ]);

  const handleSelectConfrontationChoice = useCallback((choiceId: string) => {
    if (!caseConfig || !hasConfrontationScript(caseConfig)) return;
    setScriptedConfrontation(prev => {
      if (!prev) return prev;
      const next = advanceScriptedConfrontation(prev, choiceId, {
        caseConfig,
        knowledgeGraph,
        activeEdges: edges,
        placedNodes,
      });
      if (next.phase === 'resolved' && next.stars && !scriptedVictoryRecordedRef.current) {
        scriptedVictoryRecordedRef.current = true;
        onConfrontationVictory?.(next.stars, next.wifeTitle);
      }
      return next;
    });
  }, [caseConfig, edges, knowledgeGraph, onConfrontationVictory, placedNodes]);

  const releaseEpilogue = useCallback(() => {
    const epilogue = caseConfig?.epilogueNotification;
    if (epilogue && scriptedConfrontation?.phase === 'resolved') onEpilogue?.(epilogue);
  }, [caseConfig, onEpilogue, scriptedConfrontation]);

  const handleCloseConfrontation = useCallback(() => {
    // The room calls this twice for one close, so the game-over screen is guarded.
    if (
      scriptedConfrontation?.phase === 'failed' &&
      !scriptedConfrontation.isSafePractice &&
      scriptedConfrontation.isMaxStrikesReached &&
      !caughtRef.current
    ) {
      caughtRef.current = true;
      onCaught?.();
      onClose();
    }
    releaseEpilogue();
    setIsConfronting(false);
    setScriptedConfrontation(null);
  }, [onCaught, onClose, releaseEpilogue, scriptedConfrontation]);

  const handleCancelConfrontation = useCallback(() => {
    setIsConfirmingConfrontation(false);
  }, []);

  const handleForgiveAndAdvance = useCallback(() => {
    releaseEpilogue();
    setIsConfronting(false);
    setScriptedConfrontation(null);
    onNextLevel?.();
    onClose();
  }, [onClose, onNextLevel, releaseEpilogue]);

  return {
    isConfirmingConfrontation,
    confrontationPreflight: confirmPreflight,
    selectedConfrontationSuspectId,
    isConfronting,
    confrontationEvaluation,
    scriptedConfrontation,
    suspectsOnBoard,
    handleOpenConfrontation,
    handleSelectConfrontationSuspect,
    handleExecuteConfrontation,
    handleSelectConfrontationChoice,
    handleCloseConfrontation,
    handleCancelConfrontation,
    handleForgiveAndAdvance,
  };
}
