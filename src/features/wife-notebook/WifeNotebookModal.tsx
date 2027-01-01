import React, { useState, useMemo, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { placeNewNodesBelow, CANVAS_HEIGHT, CANVAS_WIDTH } from './graphEngine';
import { evaluateBoard, evaluateUnmaskedSuspects, getKeyConnectionProgress } from './evidenceEngine';
import {
  loadSavedCorkboard,
  persistCorkboard,
  pruneEdgesToNodes,
  restoreCorkboardState,
  deriveNodesFromTaggedEvidence,
} from './corkboardState';
import { useBoardActions } from './components/controls/useBoardActions';
import { useCorkboardViewport } from './useCorkboardViewport';
import { useNotebookUndo } from './useNotebookUndo';
import { useConfrontationFlow } from './useConfrontationFlow';
import { CorkboardCanvas } from './components/CorkboardCanvas';
import { WifeHintNote } from './components/board/BoardOverlays';
import { NotebookOverlayControls } from './components/NotebookOverlayControls';
import { ConfrontationConfirmModal } from './components/ConfrontationConfirmModal';
import { ConfrontationModal } from './components/ConfrontationModal';
import { EvidenceContextModal } from './components/EvidenceContextModal';
import './notebook.css';
import { requestMusic } from '../../shared/audio/gameAudio';
import type { PlacedNode, CorkboardViewport, PairingState, TaggedEvidenceItem } from './types';
import type { CaseKnowledgeGraph, BoardString } from '../../shared/contracts/knowledge-graph';
import type { AppDefinition, AppId } from '../../shared/contracts/app-contracts';
import type { CaseConfig, EpilogueNotification } from '../../shared/contracts/case-schema';
import { buildRideRouteLookup } from '../../shared/map/tripRouteResolver';

export { restoreCorkboardState, deriveNodesFromTaggedEvidence } from './corkboardState';
export type { CorkboardMode } from './corkboardState';

/** A board with no case data: strings can be tied, nothing is proven. */
const EMPTY_GRAPH: CaseKnowledgeGraph = { nodes: [], edges: [], evidence: [] };

export interface WifeNotebookModalProps {
  isOpen?: boolean;
  getSourceApp?: (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;
  caseId?: string;
  caseTitle?: string;
  caseConfig?: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  taggedSuspects?: TaggedEvidenceItem[];
  currentStrikes?: number;
  maxStrikes?: number;
  wifeHint?: string;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onClose: () => void;
  onNavigateToSource?: (appId: AppId, recordRefId?: string) => void;
  /** Reports when the confirm or confrontation screen opens and closes. */
  onConfrontationActiveChange?: (active: boolean) => void;
  onReturnHome?: () => void;
  onUpdateTaggedSuspects?: (suspects: TaggedEvidenceItem[]) => void;
  onApplyConfrontationStrike?: () => void;
  onConfrontationVictory?: (stars: 1 | 2 | 3, wifeTitle?: string) => void;
  onWonBeatsChange?: (beatIds: string[]) => void;
  /** Phone message held during the confrontation, released when the player leaves a won one. */
  onEpilogue?: (notification: EpilogueNotification) => void;
  onNextLevel?: () => void;
  onCaught?: () => void;
  hasNextLevel?: boolean;
}

export const WifeNotebookModal: React.FC<WifeNotebookModalProps> = ({
  isOpen,
  caseId,
  caseTitle: _caseTitle,
  caseConfig,
  getSourceApp,
  knowledgeGraph = caseConfig?.knowledgeGraph ?? EMPTY_GRAPH,
  taggedSuspects,
  currentStrikes,
  maxStrikes,
  wifeHint,
  isMuted = false,
  onToggleMute,
  onClose,
  onNavigateToSource,
  onConfrontationActiveChange,
  onReturnHome: _onReturnHome,
  onUpdateTaggedSuspects,
  onApplyConfrontationStrike,
  onConfrontationVictory,
  onWonBeatsChange,
  onEpilogue,
  onNextLevel,
  onCaught,
  hasNextLevel = true,
}) => {
  // All tagged evidence derived from PlaySession
  const allTaggedNodes = useMemo(() => {
    return deriveNodesFromTaggedEvidence(knowledgeGraph, taggedSuspects);
  }, [knowledgeGraph, taggedSuspects]);

  // Load saved corkboard state from localStorage
  const savedState = useMemo(() => {
    return loadSavedCorkboard(caseId);
  }, [caseId]);

  // Placed nodes restored from saved state + auto-place any new tagged clues in 3 centered columns below existing clues
  const [boardInit] = useState(() => restoreCorkboardState(savedState, allTaggedNodes));
  const [placedNodes, setPlacedNodes] = useState<PlacedNode[]>(boardInit.placedNodes);

  // Edges restored from saved state, pruned to currently placed nodes so removed/reset cards leave no phantom links
  const [storedEdges, setEdges] = useState<BoardString[]>(boardInit.edges);
  const edges = useMemo(() => pruneEdgesToNodes(storedEdges, placedNodes), [storedEdges, placedNodes]);
  // Cards as graded: the placed card with the newest pinned content.
  const cards = useMemo(() => {
    const tagged = new Map(allTaggedNodes.map(node => [node.nodeId, node]));
    return placedNodes.map(placed => ({ ...placed, ...tagged.get(placed.nodeId) }));
  }, [placedNodes, allTaggedNodes]);

  const [activePairing, setActivePairing] = useState<PairingState>({ sourceNodeId: null });
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [inspectedEvidence, setInspectedEvidence] = useState<{ nodeId: string; entryId?: string } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const hasDirtyBoardRef = useRef(false);

  const handleDismissSelection = useCallback(() => {
    setSelectedCardId(null);
    setSelectedEdgeId(null);
    // Same object when nothing was picked, so a double tap does not redraw every card.
    setActivePairing(prev => (prev.sourceNodeId ? { sourceNodeId: null } : prev));
  }, []);

  const {
    boardMode,
    boardModeRef,
    viewport,
    viewportRef,
    isAnimatingRef,
    isPinching,
    planeRef,
    surfaceRef,
    enterFocusView,
    focusOnCards,
    handleBoardFocus,
    boardContainerProps,
  } = useCorkboardViewport({
    caseId,
    savedState,
    initialPlacedNodes: boardInit.placedNodes,
    placedNodes,
    boardRef,
    onDismissSelection: handleDismissSelection,
  });

  const saveCorkboard = useCallback((
    targetCaseId: string | undefined,
    nextNodes: PlacedNode[],
    nextEdges: BoardString[],
    nextViewport?: CorkboardViewport,
  ) => {
    hasDirtyBoardRef.current = false;
    persistCorkboard(targetCaseId, nextNodes, nextEdges, nextViewport, boardModeRef.current);
  }, [boardModeRef]);

  const prevTaggedIdsRef = useRef<Set<string>>(new Set(allTaggedNodes.map(n => n.nodeId)));
  const latestEdgesRef = useRef(edges);
  useLayoutEffect(() => {
    latestEdgesRef.current = edges;
  }, [edges]);

  // Synchronize placed nodes content (messages, label, subtitle) and auto-place newly arriving tagged clues
  useEffect(() => {
    const nextTaggedIds = new Set(allTaggedNodes.map(n => n.nodeId));
    const removedFromTags = new Set(
      [...prevTaggedIdsRef.current].filter(id => !nextTaggedIds.has(id)),
    );
    prevTaggedIdsRef.current = nextTaggedIds;

    setPlacedNodes(prevPlaced => {
      const filtered = removedFromTags.size > 0
        ? prevPlaced.filter(node => !removedFromTags.has(node.nodeId))
        : prevPlaced;
      const removedAnyNode = filtered.length !== prevPlaced.length;

      const placedIds = new Set(filtered.map(n => n.nodeId));
      const unplaced = allTaggedNodes.filter(n => !placedIds.has(n.nodeId));

      let changed = removedAnyNode;
      const updatedExisting = filtered.map(placed => {
        const matching = allTaggedNodes.find(n => n.nodeId === placed.nodeId);
        if (!matching) return placed;
        const messagesEqual = JSON.stringify(placed.messages) === JSON.stringify(matching.messages);
        const mediaEqual = placed.imageSrc === matching.imageSrc &&
          placed.imagePosition === matching.imagePosition &&
          placed.imageAspect === matching.imageAspect &&
          placed.isVideo === matching.isVideo &&
          placed.videoDuration === matching.videoDuration &&
          placed.videoUrl === matching.videoUrl;
        if (placed.label === matching.label && placed.subtitle === matching.subtitle && messagesEqual && mediaEqual) {
          return placed;
        }
        changed = true;
        return {
          ...placed,
          ...matching,
          x: placed.x,
          y: placed.y,
        };
      });

      if (unplaced.length > 0) {
        const newlyPlaced = placeNewNodesBelow(updatedExisting, unplaced);
        const nextResult = [...updatedExisting, ...newlyPlaced];
        saveCorkboard(caseId, nextResult, pruneEdgesToNodes(latestEdgesRef.current, nextResult));
        return nextResult;
      }

      if (changed) {
        saveCorkboard(caseId, updatedExisting, pruneEdgesToNodes(latestEdgesRef.current, updatedExisting));
        return updatedExisting;
      }

      return prevPlaced;
    });

    if (removedFromTags.size > 0) {
      setEdges(prevEdges => {
        const nextEdges = prevEdges.filter(
          edge => !removedFromTags.has(edge.sourceNodeId) && !removedFromTags.has(edge.targetNodeId),
        );
        return nextEdges.length === prevEdges.length ? prevEdges : nextEdges;
      });
    }
  }, [allTaggedNodes, caseId, saveCorkboard]);

  // Graph Evaluation State
  const unmaskedSuspectIds = useMemo(
    () => evaluateUnmaskedSuspects(knowledgeGraph, edges, cards),
    [knowledgeGraph, edges, cards],
  );

  const board = useMemo(
    () => evaluateBoard(knowledgeGraph, edges, cards),
    [knowledgeGraph, edges, cards],
  );

  const {
    pushUndo,
    activeUndo,
    pauseUndoTimer,
    resumeUndoTimer,
    handleDeleteCard,
    handleDeleteMessage,
    handleExecuteUndo,
  } = useNotebookUndo({
    caseId,
    placedNodes,
    edges,
    taggedSuspects,
    selectedCardId,
    activePairing,
    setPlacedNodes,
    setEdges,
    setSelectedCardId,
    setActivePairing,
    saveCorkboard,
    onUpdateTaggedSuspects,
  });

  const confrontation = useConfrontationFlow({
    caseId,
    caseConfig,
    knowledgeGraph,
    placedNodes: cards,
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
  });

  const confrontationActive = confrontation.isConfirmingConfrontation || confrontation.isConfronting;
  useEffect(() => {
    onConfrontationActiveChange?.(confrontationActive);
  }, [confrontationActive, onConfrontationActiveChange]);

  // Flush position after close slide completes so storage serialization never stalls frame 1.
  const prevIsOpen = useRef(isOpen);
  useEffect(() => {
    let timer: number | undefined;
    if (prevIsOpen.current && !isOpen) {
      const snapshotViewport = viewportRef.current;
      timer = window.setTimeout(() => {
        saveCorkboard(caseId, placedNodes, edges, snapshotViewport);
      }, 360);
    }
    prevIsOpen.current = isOpen;
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [isOpen, caseId, placedNodes, edges, viewportRef, saveCorkboard]);

  // Card Movement Handler (repositioning card on the corkboard & persisting)
  const handleMoveNode = useCallback((nodeId: string, x: number, y: number) => {
    hasDirtyBoardRef.current = true;
    setPlacedNodes(prev => prev.map(n => (n.nodeId === nodeId ? { ...n, x, y } : n)));
  }, []);

  // Save once movement settles, and flush the last position when leaving.
  const didMountPersistEffectRef = useRef(false);
  useEffect(() => {
    if (!didMountPersistEffectRef.current) {
      didMountPersistEffectRef.current = true;
      return;
    }
    hasDirtyBoardRef.current = true;
    const timer = window.setTimeout(
      () => saveCorkboard(caseId, placedNodes, edges, viewport),
      150,
    );
    return () => window.clearTimeout(timer);
  }, [caseId, placedNodes, edges, viewport, saveCorkboard]);

  const latestBoard = useRef({ caseId, placedNodes, edges, viewport });
  useEffect(() => {
    latestBoard.current = { caseId, placedNodes, edges, viewport };
  }, [caseId, placedNodes, edges, viewport]);

  useEffect(() => {
    const flushIfDirty = () => {
      if (!hasDirtyBoardRef.current) return;
      const board = latestBoard.current;
      saveCorkboard(board.caseId, board.placedNodes, board.edges, board.viewport);
    };
    window.addEventListener('pagehide', flushIfDirty);
    return () => {
      window.removeEventListener('pagehide', flushIfDirty);
      flushIfDirty();
    };
  }, [saveCorkboard]);

  const handleSelectEdge = useCallback((edgeId: string | null) => {
    setSelectedEdgeId(edgeId);
    if (edgeId !== null) {
      setSelectedCardId(null);
      setActivePairing({ sourceNodeId: null });
    }
  }, []);

  const { notice, handleSelectNode, handleSeverEdge, handleAutoArrange } = useBoardActions({
    caseId,
    knowledgeGraph,
    allTaggedNodes,
    placedNodes,
    edges,
    activePairing,
    setActivePairing,
    setSelectedCardId,
    setSelectedEdgeId,
    setPlacedNodes,
    setEdges,
    saveCorkboard,
    pushUndo,
    boardRef,
    boardModeRef,
    viewportRef,
    focusOnCards,
  });

  const handleRemoveNode = useCallback((nodeId: string) => {
    handleDeleteCard(nodeId);
  }, [handleDeleteCard]);

  const handleCenterCluster = useCallback(() => {
    if (placedNodes.length === 0) {
      enterFocusView({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 });
      return;
    }
    const avgX = placedNodes.reduce((acc, n) => acc + n.x + 105, 0) / placedNodes.length;
    const avgY = placedNodes.reduce((acc, n) => acc + n.y + 50, 0) / placedNodes.length;
    enterFocusView({ x: avgX, y: avgY });
  }, [placedNodes, enterFocusView]);

  const handleSelectCard = useCallback((id: string | null) => {
    setSelectedCardId(id);
    if (id !== null) setSelectedEdgeId(null);
  }, []);

  const handleNavigateToSource = useCallback((appId?: string, recordId?: string) => {
    saveCorkboard(caseId, placedNodes, edges, viewportRef.current);
    onNavigateToSource?.(appId as AppId, recordId);
  }, [caseId, edges, onNavigateToSource, placedNodes, saveCorkboard, viewportRef]);

  const handleCancelPairing = useCallback(() => setActivePairing({ sourceNodeId: null }), []);

  const handleInspectNode = useCallback((nodeId: string, entryId?: string) => {
    setInspectedEvidence({ nodeId, entryId });
  }, []);

  const inspectedNode = useMemo(
    () => (inspectedEvidence ? placedNodes.find(n => n.nodeId === inspectedEvidence.nodeId) ?? null : null),
    [inspectedEvidence, placedNodes],
  );

  const wonBeatIds = useMemo(() => [...board.wonBeats.keys()], [board]);

  useEffect(() => {
    onWonBeatsChange?.(wonBeatIds);
  }, [wonBeatIds, onWonBeatsChange]);

  const keyConnectionProgress = useMemo(
    () => getKeyConnectionProgress(edges, knowledgeGraph, cards),
    [edges, knowledgeGraph, cards],
  );

  const rideRouteLookup = useMemo(
    () => buildRideRouteLookup(caseConfig?.appsData?.['ride-hailing']),
    [caseConfig?.appsData],
  );

  const showdown = isOpen && confrontation.isConfronting;
  useEffect(() => (showdown ? requestMusic('showdown') : undefined), [showdown]);

  return (
    <div className="wife-notebook soft-type font-sans relative w-full h-full flex flex-col overflow-hidden bg-[#090C10] text-[#F1F5F9]">
      {/* Full-bleed Corkboard Viewport */}
      <div ref={boardRef} className="relative flex-1 w-full h-full overflow-hidden min-h-0" {...boardContainerProps} onFocus={handleBoardFocus}>
        {wifeHint && <WifeHintNote text={wifeHint} />}
        <CorkboardCanvas
          getSourceApp={getSourceApp}
          viewport={viewport}
          viewportRef={viewportRef}
          isAnimatingRef={isAnimatingRef}
          planeRef={planeRef}
          surfaceRef={surfaceRef}
          mode={boardMode}
          isOpen={isOpen}
          isPinching={isPinching}
          placedNodes={placedNodes}
          edges={edges}
          verifiedKeyEdgeIds={board.redStringIds}
          rideRouteLookup={rideRouteLookup}
          activePairing={activePairing}
          unmaskedSuspectIds={unmaskedSuspectIds}
          selectedEdgeId={selectedEdgeId}
          selectedNodeId={selectedCardId}
          onSelectNode={handleSelectNode}
          onSelectCard={handleSelectCard}
          onMoveNode={handleMoveNode}
          onSelectEdge={handleSelectEdge}
          onCutEdge={handleSeverEdge}
          onRemoveNode={handleRemoveNode}
          onDeleteCard={handleDeleteCard}
          onDeleteMessage={handleDeleteMessage}
          onInspectNode={handleInspectNode}
          onNavigateToSource={handleNavigateToSource}
        />

        <NotebookOverlayControls
          placedCount={placedNodes.length}
          verifiedKeyCount={keyConnectionProgress.verifiedCount}
          requiredKeyCount={keyConnectionProgress.requiredCount}
          activeUndo={activeUndo}
          notice={notice}
          isPairing={activePairing.sourceNodeId !== null}
          isStringSelected={selectedEdgeId !== null}
          onCancelPairing={handleCancelPairing}
          onCutString={() => selectedEdgeId && handleSeverEdge(selectedEdgeId)}
          onClearString={() => handleSelectEdge(null)}
          onCenterCluster={handleCenterCluster}
          onClose={onClose}
          onAutoArrange={handleAutoArrange}
          onOpenConfrontation={confrontation.handleOpenConfrontation}
          onPauseUndoTimer={pauseUndoTimer}
          onResumeUndoTimer={resumeUndoTimer}
          onExecuteUndo={handleExecuteUndo}
        />
      </div>

      {/* Full-Context Evidence Reader Modal */}
      {inspectedNode && (
        <EvidenceContextModal
          node={inspectedNode}
          highlightedEntryId={inspectedEvidence?.entryId ?? null}
          isUnmasked={unmaskedSuspectIds.includes(inspectedNode.nodeId)}
          getSourceApp={getSourceApp}
          rideRouteLookup={rideRouteLookup}
          onClose={() => setInspectedEvidence(null)}
        />
      )}

      {/* Pre-confrontation Confirmation Modal */}
      {caseConfig && confrontation.isConfirmingConfrontation && confrontation.confrontationPreflight && (
        <ConfrontationConfirmModal
          isOpen={confrontation.isConfirmingConfrontation}
          preflight={confrontation.confrontationPreflight}
          suspectsOnBoard={confrontation.suspectsOnBoard}
          getSourceApp={getSourceApp}
          selectedSuspectId={confrontation.selectedConfrontationSuspectId}
          husbandName={caseConfig.husband.shortName}
          levelNumber={caseConfig.levelNumber}
          onSelectSuspect={confrontation.handleSelectConfrontationSuspect}
          onConfirmConfront={confrontation.handleExecuteConfrontation}
          onCancel={confrontation.handleCancelConfrontation}
        />
      )}

      {/* Anytime Confrontation Hub Overlay (US-016) */}
      {confrontation.isConfronting && (confrontation.scriptedConfrontation || confrontation.confrontationEvaluation) && (
        <ConfrontationModal
          isOpen={confrontation.isConfronting}
          session={confrontation.scriptedConfrontation}
          evaluation={confrontation.confrontationEvaluation}
          maxStrikes={maxStrikes || caseConfig?.allowedStrikes || 5}
          hasNextLevel={hasNextLevel}
          isMuted={isMuted}
          onToggleMute={onToggleMute}
          onSelectChoice={confrontation.handleSelectConfrontationChoice}
          onContinueInvestigation={confrontation.handleCloseConfrontation}
          onForgiveAndAdvance={confrontation.handleForgiveAndAdvance}
          onClose={confrontation.handleCloseConfrontation}
        />
      )}
    </div>
  );
};
