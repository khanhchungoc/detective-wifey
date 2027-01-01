import { useCallback, useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { BoardString, CaseGraphNode, CaseKnowledgeGraph } from '../../../../shared/contracts/knowledge-graph';
import { createEdgeBetweenNodes, evaluateBoard } from '../../evidenceEngine';
import { pruneEdgesToNodes } from '../../corkboardState';
import { areNodesConnected, autoArrangeNodes } from '../../graphEngine';
import type { BoardNotice, CorkboardViewport, PairingState, PlacedNode, UndoAction } from '../../types';

const NOTICE_MS = 2600;
export const LINK_NOTICES = {
  match: 'Khớp. Chứng cứ này anh ta không chối được.',
  combined: 'Hai manh mối này ghép lại thì hết đường chối.',
  partial: 'Có liên quan, nhưng anh ta vẫn chối được.',
  noMatch: 'Hai manh mối này chưa khớp.',
  repeat: 'Hai thẻ này đã nối rồi.',
} as const;

/** The line that answers one link attempt, or null when there is nothing to add. */
export function describeLink(
  graph: CaseKnowledgeGraph,
  edges: BoardString[],
  newEdge: BoardString | null,
  isDuplicate: boolean,
  cards: readonly CaseGraphNode[] = [],
): Omit<BoardNotice, 'id'> | null {
  if (isDuplicate) return { text: LINK_NOTICES.repeat };
  if (!newEdge) return null;
  const before = evaluateBoard(graph, edges, cards);
  const after = evaluateBoard(graph, [...edges, newEdge], cards);
  const completesUndeniable = graph.evidence.some(evidence => evidence.strength === 'undeniable' &&
    after.provenIds.has(evidence.evidenceId) && !before.provenIds.has(evidence.evidenceId));
  if (completesUndeniable) return { text: LINK_NOTICES.match, isMatch: true };
  if (after.combinedPairs.length > before.combinedPairs.length) return { text: LINK_NOTICES.combined, isMatch: true };
  if (!after.links.has(newEdge.edgeId)) return { text: LINK_NOTICES.noMatch };
  // A second route inside an already red group is not wrong, so it stays quiet.
  return after.redStringIds.includes(newEdge.edgeId) ? null : { text: LINK_NOTICES.partial };
}

/** Puts the earlier positions back, leaving cards that arrived since where they are. */
export function restorePositions(nodes: PlacedNode[], before: readonly PlacedNode[]): PlacedNode[] {
  const byId = new Map(before.map(node => [node.nodeId, node]));
  return nodes.map(node => {
    const old = byId.get(node.nodeId);
    return old ? { ...node, x: old.x, y: old.y } : node;
  });
}

/** Adds a cut string again, unless the two cards were linked again in the meantime. */
export function restoreEdge(edges: BoardString[], cut: BoardString): BoardString[] {
  return areNodesConnected(edges, cut.sourceNodeId, cut.targetNodeId) ? edges : [...edges, cut];
}

function undoable(type: 'cut' | 'arrange', message: string, revert: () => void): UndoAction {
  const timestamp = Date.now();
  return { id: `undo_${type}_${timestamp}`, type, message, affectedNodeId: '', wasPlaced: true, timestamp, revert };
}

interface BoardActionsParams {
  caseId?: string;
  knowledgeGraph: CaseKnowledgeGraph;
  allTaggedNodes: CaseGraphNode[];
  placedNodes: PlacedNode[];
  edges: BoardString[];
  activePairing: PairingState;
  setActivePairing: Dispatch<SetStateAction<PairingState>>;
  setSelectedCardId: Dispatch<SetStateAction<string | null>>;
  setSelectedEdgeId: Dispatch<SetStateAction<string | null>>;
  setPlacedNodes: Dispatch<SetStateAction<PlacedNode[]>>;
  setEdges: Dispatch<SetStateAction<BoardString[]>>;
  saveCorkboard: (caseId: string | undefined, nodes: PlacedNode[], edges: BoardString[], viewport?: CorkboardViewport) => void;
  pushUndo: (action: UndoAction) => void;
  boardRef: RefObject<HTMLDivElement | null>;
  boardModeRef: RefObject<'wall' | 'focus' | undefined>;
  viewportRef: RefObject<CorkboardViewport>;
  focusOnCards: (nodes: PlacedNode[]) => void;
}

/** Player actions that change the board: link two cards, cut a string, tidy up. */
export function useBoardActions({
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
}: BoardActionsParams) {
  const [notice, setNotice] = useState<BoardNotice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Tap-to-connect: the first card starts the string, the second ties it.
  const handleSelectNode = useCallback((nodeId: string) => {
    // Only the card that starts a string is selected: tying or cancelling must not flash a second ring.
    setSelectedCardId(activePairing.sourceNodeId ? null : nodeId);
    setSelectedEdgeId(null); // Mutually exclusive: deselect string when selecting card
    setNotice(null);
    if (!activePairing.sourceNodeId) {
      setActivePairing({ sourceNodeId: nodeId });
      return;
    }

    if (activePairing.sourceNodeId === nodeId) {
      setActivePairing({ sourceNodeId: null });
      return;
    }

    const { newEdge, isDuplicate } = createEdgeBetweenNodes(
      knowledgeGraph,
      edges,
      activePairing.sourceNodeId,
      nodeId,
      allTaggedNodes,
    );
    const answer = describeLink(knowledgeGraph, edges, newEdge, isDuplicate, allTaggedNodes);
    if (answer) setNotice({ ...answer, id: Date.now() });

    if (newEdge && !isDuplicate) {
      setEdges(prev => {
        const updated = pruneEdgesToNodes([...prev, newEdge], placedNodes);
        saveCorkboard(caseId, placedNodes, updated);
        return updated;
      });
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          const after = evaluateBoard(knowledgeGraph, [...edges, newEdge], allTaggedNodes);
          if (after.redStringIds.includes(newEdge.edgeId)) {
            navigator.vibrate([50, 50, 80]);
          } else if (after.links.has(newEdge.edgeId)) {
            navigator.vibrate([40, 50, 40]);
          } else {
            navigator.vibrate(20);
          }
        } catch { /* ignore */ }
      }
    }

    setActivePairing({ sourceNodeId: null });
  }, [activePairing.sourceNodeId, allTaggedNodes, caseId, edges, knowledgeGraph, placedNodes, saveCorkboard, setActivePairing, setEdges, setSelectedCardId, setSelectedEdgeId]);

  const handleSeverEdge = useCallback((edgeId: string) => {
    const cut = edges.find(edge => edge.edgeId === edgeId);
    if (!cut) return;
    setEdges(prev => {
      const updated = pruneEdgesToNodes(prev.filter(e => e.edgeId !== edgeId), placedNodes);
      saveCorkboard(caseId, placedNodes, updated);
      return updated;
    });
    setSelectedEdgeId(null);
    pushUndo(undoable('cut', 'Đã cắt dây.', () => setEdges(prev => restoreEdge(prev, cut))));
  }, [caseId, edges, placedNodes, pushUndo, saveCorkboard, setEdges, setSelectedEdgeId]);

  const handleAutoArrange = useCallback(() => {
    const cards = new Map(
      Array.from(boardRef.current?.querySelectorAll<HTMLElement>('[data-node-id]') ?? [])
        .map(card => [card.dataset.nodeId, card]),
    );
    const updated = autoArrangeNodes(placedNodes, edges, nodeId => {
      const card = cards.get(nodeId);
      return card ? { width: card.offsetWidth, height: card.offsetHeight } : undefined;
    });
    const show = (nodes: PlacedNode[]) => {
      if (boardModeRef.current === 'focus') focusOnCards(nodes);
    };
    show(updated);
    if (updated.every((node, i) => node.x === placedNodes[i].x && node.y === placedNodes[i].y)) return;
    setPlacedNodes(updated);
    saveCorkboard(caseId, updated, edges, viewportRef.current);
    pushUndo(undoable('arrange', 'Đã xếp gọn các thẻ.', () => {
      setPlacedNodes(prev => restorePositions(prev, placedNodes));
      show(placedNodes);
    }));
  }, [boardModeRef, boardRef, caseId, edges, focusOnCards, placedNodes, pushUndo, saveCorkboard, setPlacedNodes, viewportRef]);

  return { notice, handleSelectNode, handleSeverEdge, handleAutoArrange };
}
