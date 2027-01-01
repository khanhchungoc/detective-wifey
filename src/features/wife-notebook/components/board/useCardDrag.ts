import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import type { BoardString } from '../../../../shared/contracts/knowledge-graph';
import { PIN_OFFSET_X, PIN_OFFSET_Y, calculateYarnStringCurve, clampCardPosition } from '../../graphEngine';
import type { CorkboardViewport, PlacedNode } from '../../types';

interface CardDragOptions {
  edges: BoardString[];
  nodeMap: ReadonlyMap<string, PlacedNode>;
  isKeyEdge: (edge: BoardString) => boolean;
  svgRef: RefObject<SVGSVGElement | null>;
  zoomRef: RefObject<number>;
  viewportRef?: RefObject<CorkboardViewport>;
  isAnimatingRef?: RefObject<boolean>;
  isPinching: boolean;
  /** True in wall view, where cards are not interactive. A ref, so a view change does not redraw the cards. */
  isWallRef: RefObject<boolean>;
  /** Receives the function that drops a drag, for the parent to call when the view changes. */
  cancelDragRef: RefObject<() => void>;
  onSelectNode: (nodeId: string) => void;
  onSelectCard?: (nodeId: string | null) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
  /** A tap on a card's picture. */
  onOpenMedia?: (nodeId: string, entryId?: string) => void;
}

interface CardDrag {
  pointerId: number;
  nodeId: string;
  element: HTMLElement;
  tiltDeg: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  pendingX: number;
  pendingY: number;
  hasMoved: boolean;
  /** Entry id when the press started on a picture. */
  media?: string;
  connectedEdges: Array<{
    isSource: boolean;
    otherX: number;
    otherY: number;
    isKeyString: boolean;
    paths: SVGPathElement[];
  }>;
}

/** Card dragging: GPU transform plus connected SVG paths written directly, with 0 React re-renders per move. */
export function useCardDrag({
  edges,
  nodeMap,
  isKeyEdge,
  svgRef,
  zoomRef,
  viewportRef,
  isAnimatingRef,
  isPinching,
  isWallRef,
  cancelDragRef,
  onSelectNode,
  onSelectCard,
  onMoveNode,
  onOpenMedia,
}: CardDragOptions) {
  // Active dragging node ID for cursor and rotation styling
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [cardStack, setCardStack] = useState<string[]>([]);
  const cardDragRef = useRef<CardDrag | null>(null);
  const dragFrameRef = useRef<number | null>(null);
  // Press inside the left swipe-back strip: never drags, but still selects if it stays a tap.
  const edgeTapRef = useRef<{ pointerId: number; nodeId: string; x: number; y: number } | null>(null);

  const applyLiveCardDrag = (drag: CardDrag) => {
    const deltaX = drag.pendingX - drag.origX;
    const deltaY = drag.pendingY - drag.origY;
    drag.element.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1.04)`;

    for (const conn of drag.connectedEdges) {
      const x1 = (conn.isSource ? drag.pendingX : conn.otherX) + PIN_OFFSET_X;
      const y1 = (conn.isSource ? drag.pendingY : conn.otherY) + PIN_OFFSET_Y;
      const x2 = (conn.isSource ? conn.otherX : drag.pendingX) + PIN_OFFSET_X;
      const y2 = (conn.isSource ? conn.otherY : drag.pendingY) + PIN_OFFSET_Y;
      const { pathD } = calculateYarnStringCurve(x1, y1, x2, y2, conn.isKeyString);
      for (const pathEl of conn.paths) pathEl.setAttribute('d', pathD);
    }
  };

  const resetLiveCardDragVisuals = (drag: CardDrag) => {
    drag.element.style.transform = `rotate(${drag.tiltDeg}deg)`;
  };

  const stopFrame = () => {
    if (dragFrameRef.current !== null) {
      cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = null;
    }
  };

  const flushDragMove = () => {
    stopFrame();
    const drag = cardDragRef.current;
    if (drag) {
      resetLiveCardDragVisuals(drag);
      if (drag.hasMoved) onMoveNode(drag.nodeId, drag.pendingX, drag.pendingY);
    }
  };

  const cancelCardDrag = () => {
    stopFrame();
    if (cardDragRef.current) resetLiveCardDragVisuals(cardDragRef.current);
    cardDragRef.current = null;
    setActiveDragId(null);
  };

  useEffect(() => () => {
    if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
  }, []);

  useEffect(() => {
    if (isPinching) cancelCardDrag();
  }, [isPinching]);

  useEffect(() => {
    cancelDragRef.current = cancelCardDrag;
  });

  const isLocked = () => isPinching || isWallRef.current || Boolean(isAnimatingRef?.current);

  const getDragHandlers = (node: PlacedNode, tiltDeg: number) => {
    const ownsPointer = (e: PointerEvent) => {
      const drag = cardDragRef.current;
      return drag && drag.nodeId === node.nodeId && drag.pointerId === e.pointerId ? drag : null;
    };
    const isWithinTap = (e: PointerEvent, x: number, y: number) =>
      Math.hypot(e.clientX - x, e.clientY - y) <= (e.pointerType === 'touch' ? 12 : 6);
    return {
      onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
        edgeTapRef.current = null;
        if (e.button !== 0 || isLocked()) return;
        // Don't drag if clicking action buttons; a picture drags like the paper around it.
        const button = (e.target as HTMLElement).closest('button');
        const media = button?.getAttribute('data-card-media') ?? undefined;
        if (button && media === undefined) return;
        // Yield the left-edge swipe zone to AnchoredOverlay's iOS edge-swipe-back gesture
        const overlay = (e.currentTarget as HTMLElement).closest('[data-notebook-overlay]');
        const overlayLeft = overlay ? overlay.getBoundingClientRect().left : 0;
        if (e.clientX - overlayLeft <= 44) {
          edgeTapRef.current = { pointerId: e.pointerId, nodeId: node.nodeId, x: e.clientX, y: e.clientY };
          return;
        }
        e.stopPropagation();
        cancelCardDrag();
        const cardEl = e.currentTarget as HTMLElement;
        const connectedEdges: CardDrag['connectedEdges'] = [];
        // Each string has a copy under the cards and one above, in sibling layers.
        const layers = svgRef.current?.parentElement;
        if (layers) {
          for (const edge of edges) {
            if (edge.sourceNodeId !== node.nodeId && edge.targetNodeId !== node.nodeId) continue;
            const isSource = edge.sourceNodeId === node.nodeId;
            const otherNode = nodeMap.get(isSource ? edge.targetNodeId : edge.sourceNodeId);
            if (!otherNode) continue;
            const id = CSS.escape ? CSS.escape(edge.edgeId) : edge.edgeId;
            const paths = Array.from(layers.querySelectorAll<SVGPathElement>(`[data-edge-under="${id}"] path, [data-edge-id="${id}"] path`));
            if (paths.length === 0) continue;
            connectedEdges.push({
              isSource,
              otherX: otherNode.x,
              otherY: otherNode.y,
              isKeyString: isKeyEdge(edge),
              paths,
            });
          }
        }
        cardDragRef.current = {
          pointerId: e.pointerId,
          nodeId: node.nodeId,
          element: cardEl,
          tiltDeg,
          startX: e.clientX,
          startY: e.clientY,
          origX: node.x,
          origY: node.y,
          pendingX: node.x,
          pendingY: node.y,
          hasMoved: false,
          media,
          connectedEdges,
        };
        try {
          cardEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
      },
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        const tap = edgeTapRef.current;
        if (tap?.pointerId === e.pointerId && !isWithinTap(e, tap.x, tap.y)) edgeTapRef.current = null;
        const drag = ownsPointer(e);
        if (!drag) return;
        if (isLocked()) {
          cancelCardDrag();
          return;
        }
        // Cancel any orphaned drag if the primary mouse button is no longer held (e.g. double-tap intercepted pointerup)
        if (e.pointerType === 'mouse' && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
          cancelCardDrag();
          return;
        }
        e.stopPropagation();
        const rawDx = e.clientX - drag.startX;
        const rawDy = e.clientY - drag.startY;
        if (!drag.hasMoved) {
          if (isWithinTap(e, drag.startX, drag.startY)) return;
          drag.hasMoved = true;
          // A press is not a drag: lift only now. Committed at once, so React cannot overwrite the live transform later.
          flushSync(() => {
            setActiveDragId(node.nodeId);
            setCardStack(previous => [...previous.filter(id => id !== node.nodeId && nodeMap.has(id)), node.nodeId]);
          });
        }
        const currentZoom = viewportRef?.current.zoom ?? zoomRef.current;
        const clamped = clampCardPosition(drag.origX + rawDx / currentZoom, drag.origY + rawDy / currentZoom);
        drag.pendingX = clamped.x;
        drag.pendingY = clamped.y;
        if (dragFrameRef.current === null) {
          dragFrameRef.current = requestAnimationFrame(() => {
            dragFrameRef.current = null;
            if (cardDragRef.current) applyLiveCardDrag(cardDragRef.current);
          });
        }
      },
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
        const tap = edgeTapRef.current;
        edgeTapRef.current = null;
        if (tap?.pointerId === e.pointerId && tap.nodeId === node.nodeId && isWithinTap(e, tap.x, tap.y)) {
          onSelectCard?.(node.nodeId);
          onSelectNode(node.nodeId);
          return;
        }
        const drag = ownsPointer(e);
        if (!drag) return;
        if (isLocked()) {
          cancelCardDrag();
          return;
        }
        flushDragMove();
        cardDragRef.current = null;
        setActiveDragId(null);
        try {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        if (!drag.hasMoved && drag.media !== undefined && onOpenMedia && !(e.currentTarget as HTMLElement).dataset?.linking) {
          onOpenMedia(node.nodeId, drag.media || undefined);
        } else if (!drag.hasMoved) {
          // Click / tap selects card and handles pairing
          onSelectCard?.(node.nodeId);
          onSelectNode(node.nodeId);
        }
      },
      onLostPointerCapture: (e: PointerEvent<HTMLDivElement>) => {
        if (ownsPointer(e)) cancelCardDrag();
      },
      onPointerCancel: (e: PointerEvent<HTMLDivElement>) => {
        edgeTapRef.current = null;
        if (ownsPointer(e)) cancelCardDrag();
      },
    };
  };

  return { activeDragId, cardStack, getDragHandlers };
}
