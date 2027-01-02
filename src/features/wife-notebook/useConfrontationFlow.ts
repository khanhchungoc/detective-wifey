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
  mistakes?: number;
  onClose: () => void;
  onMistake?: () => void;
  onConfrontationVictory?: (stars: 1 | 2 | 3, wifeTitle?: string) => void;
  onEpilogue?: (notification: EpilogueNotification) => void;
  onNextLevel?: () => void;
}

export function useConfrontationFlow({
  caseId,
  caseConfig,
  knowledgeGraph,
  placedNodes,
  edges,
  taggedSuspects,
  unmaskedSuspectIds,
  mistakes,
  onClose,
  onMistake,
  onConfrontationVictory,
  onEpilogue,
  onNextLevel,
}: UseConfrontationFlowParams) {
  const [isConfirmingConfrontation, setIsConfirmingConfrontation] = useState(false);
  const [confrontationPreflight, setConfrontationPreflight] = useState<ConfrontationPreflightInfo | null>(null);
  const [selectedConfrontationSuspectId, setSelectedConfrontationSuspectId] = useState<string | null>(null);
  const [isConfronting, setIsConfronting] = useState(false);
  const [confrontationEvaluation, setConfrontationEvaluation] = useState<ConfrontationEvaluationResult | null>(null);
  const [scriptedConfrontation, setScriptedConfrontation] = useState<ScriptedConfrontationState | null>(null);
  const scriptedMistakeCountedRef = useRef(false);
  const scriptedVictoryRecordedRef = useRef(false);

  // The mistake is saved as soon as the run fails, so a reload cannot take it back. The ref counts once.
  useEffect(() => {
    if (scriptedConfrontation?.phase !== 'failed' || scriptedConfrontation.isSafePractice) return;
    if (scriptedConfrontation.failureCause === 'unlinked') return;
    if (scriptedMistakeCountedRef.current) return;
    scriptedMistakeCountedRef.current = true;
    onMistake?.();
  }, [scriptedConfrontation, onMistake]);

  const confirmPreflight = useMemo(() => confrontationPreflight && {
    ...confrontationPreflight,
    needsStrings: edges.length === 0 && placedNodes.length > 1,
  }, [confrontationPreflight, edges, placedNodes]);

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
    preloadSfx('accusation', 'wrong', 'win', 'star');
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
    playSfx('accusation');

    if (hasConfrontationScript(resolvedConfig)) {
      scriptedMistakeCountedRef.current = false;
      scriptedVictoryRecordedRef.current = false;
      const initialSession = createScriptedConfrontation({
        caseConfig: resolvedConfig,
        knowledgeGraph,
        activeEdges: edges,
        placedNodes,
        accusedSuspectId: targetSuspectId,
        mistakes,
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
      mistakes,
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
      playSfx('wrong', ACCUSATION_MS);
      onMistake?.();
    } else {
      playSfx('win', ACCUSATION_MS);
      playSfx('star', ACCUSATION_MS + STAR_AFTER_WIN_MS);
      onConfrontationVictory?.(evalResult.stars, evalResult.wifeTitle);
    }
  }, [
    caseConfig,
    caseId,
    edges,
    knowledgeGraph,
    mistakes,
    onMistake,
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
    releaseEpilogue();
    setIsConfronting(false);
    setScriptedConfrontation(null);
  }, [releaseEpilogue]);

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
