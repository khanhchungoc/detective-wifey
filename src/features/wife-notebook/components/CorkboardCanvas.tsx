import React, { memo, useEffect, useLayoutEffect, useMemo, useState, useRef } from 'react';
import {
  IoNavigateOutline,
  IoGlassesOutline,
  IoPersonOutline,
  IoReceiptOutline,
  IoCallOutline,
  IoTimeOutline,
  IoLocationOutline,
  IoFlashOutline,
  IoCutOutline,
  IoCloseOutline,
  IoBookOutline,
  IoTrashOutline,
  IoExpandOutline,
} from 'react-icons/io5';
import type { AppDefinition } from '../../../shared/contracts/app-contracts';
import { ContactAvatar } from '../../../shared/ui/ContactAvatar';
import { CANVAS_HEIGHT, CANVAS_WIDTH, calculateYarnStringCurve, clampCardPosition } from '../graphEngine';
import { formatCorkboardTransform, formatSurfaceTransform } from '../useCorkboardGestures';
import chalkboardBoardUrl from '../assets/chalkboard-board.webp';
import detectiveOfficeWallUrl from '../assets/detective-office-wall.webp';
import detectiveOfficeWallDesktopUrl from '../assets/detective-office-wall-desktop.webp';
import type { CorkboardViewport, PlacedNode, PairingState } from '../types';
import type { CaseGraphEdge } from '../../../shared/contracts/knowledge-graph';
import type { ResolvedRideRouteCardData } from '../../../shared/map/tripRouteResolver';
import {
  ClueTimelineRail,
  parseNodeToTimelineEntries,
} from './ClueTimelineRail';
import { EvidenceMediaFrame, extractPhotoMeta } from './EvidenceMediaFrame';

export const CARD_WIDTH = 176;
export const PIN_OFFSET_X = 88;
export const PIN_OFFSET_Y = 3;

function getCardTiltDeg(nodeId: string): number {
  let hash = 0;
  for (let i = 0; i < nodeId.length; i++) {
    hash = (hash * 31 + nodeId.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 29) - 14) / 10;
}

function getProfileName(node: PlacedNode): string | undefined {
  if (
    node.type === 'suspect' ||
    node.type === 'alias' ||
    node.conversationId ||
    (node.visibleAlias && ['phone', 'messages', 'internet-messaging'].includes(node.sourceAppId || ''))
  ) {
    return node.visibleAlias || node.label;
  }
  return undefined;
}

/** Red strings are reserved strictly for verified key smoking-gun connections matching the top-right counter. */
function isVerifiedKeyString(edge: CaseGraphEdge, verifiedKeyEdgeIdSet: ReadonlySet<string> | null): boolean {
  return verifiedKeyEdgeIdSet
    ? verifiedKeyEdgeIdSet.has(edge.edgeId)
    : Boolean(edge.isCanonical !== false && edge.isSmokingGun);
}

const FluorescentLampHighlight = memo(function FluorescentLampHighlight() {
  return (
    <>
      {/* Subtle bar-shaped fluorescent light wash on the room wall (hidden when zoomed into focus mode) */}
      <div aria-hidden="true" className="notebook-lamp-beam pointer-events-none absolute z-[4]" />
      {/* Overhead fluorescent bar matched to the exact shape of the wall neon fixture */}
      <div aria-hidden="true" className="notebook-lamp-tube pointer-events-none absolute z-[4]" />
    </>
  );
});

interface CorkboardCanvasProps {
  getSourceApp?: (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;
  viewport: CorkboardViewport;
  viewportRef?: React.RefObject<CorkboardViewport>;
  isAnimatingRef?: React.RefObject<boolean>;
  planeRef?: React.RefObject<HTMLDivElement | null>;
  surfaceRef?: React.RefObject<HTMLDivElement | null>;
  /** 'wall' shows the whole board on a lit wall; 'focus' zooms in and pushes the wall back. */
  mode?: 'wall' | 'focus';
  isOpen?: boolean;
  isPinching?: boolean;
  placedNodes: PlacedNode[];
  edges: CaseGraphEdge[];
  verifiedKeyEdgeIds?: readonly string[];
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>;
  activePairing: PairingState;
  unmaskedSuspectIds: string[];
  activeContradictions: string[];
  selectedEdgeId: string | null;
  selectedNodeId?: string | null;
  onSelectNode: (nodeId: string) => void;
  onSelectCard?: (nodeId: string | null) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onSeverEdge: (edgeId: string) => void;
  onRemoveNode?: (nodeId: string) => void;
  onDeleteCard?: (nodeId: string) => void;
  onDeleteMessage?: (nodeId: string, messageRecordId: string) => void;
  onInspectNode?: (nodeId: string, entryId?: string) => void;
  onNavigateToSource: (sourceAppId?: string, recordRefId?: string) => void;
  onCancelPairing: () => void;
}

export { calculateYarnStringCurve } from '../graphEngine';

type CorkboardContentsProps = Omit<CorkboardCanvasProps, 'viewport' | 'planeRef' | 'surfaceRef' | 'isOpen'> & {
  zoomRef: React.RefObject<number>;
};

// Camera changes only move the parent plane; cards and strings keep their render.
const CorkboardContents = memo(function CorkboardContents({
  zoomRef,
  viewportRef: externalViewportRef,
  isAnimatingRef,
  mode = 'focus',
  getSourceApp,
  isPinching = false,
  placedNodes,
  edges,
  verifiedKeyEdgeIds,
  rideRouteLookup,
  activePairing,
  unmaskedSuspectIds,
  activeContradictions,
  selectedEdgeId,
  selectedNodeId,
  onSelectNode,
  onSelectCard,
  onMoveNode,
  onSelectEdge,
  onSeverEdge,
  onRemoveNode,
  onDeleteCard,
  onDeleteMessage,
  onInspectNode,
  onNavigateToSource,
}: CorkboardContentsProps) {
  // Map of node positions for drawing edges
  const nodeMap = useMemo(() => {
    const map = new Map<string, PlacedNode>();
    for (const node of placedNodes) {
      map.set(node.nodeId, node);
    }
    return map;
  }, [placedNodes]);

  const verifiedKeyEdgeIdSet = useMemo(
    () => (verifiedKeyEdgeIds ? new Set(verifiedKeyEdgeIds) : null),
    [verifiedKeyEdgeIds],
  );

  // Active dragging node ID for cursor and rotation styling
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [cardStack, setCardStack] = useState<string[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  // Card dragging state reference (drives GPU transform + connected SVG paths directly with 0 React re-renders)
  const cardDragRef = useRef<{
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
    connectedEdges: Array<{
      isSource: boolean;
      otherX: number;
      otherY: number;
      isKeyString: boolean;
      paths: SVGPathElement[];
    }>;
  } | null>(null);
  const dragFrameRef = useRef<number | null>(null);
  // Press inside the left swipe-back strip: never drags, but still selects if it stays a tap.
  const edgeTapRef = useRef<{ pointerId: number; nodeId: string; x: number; y: number } | null>(null);

  const applyLiveCardDrag = (drag: NonNullable<typeof cardDragRef.current>) => {
    const deltaX = drag.pendingX - drag.origX;
    const deltaY = drag.pendingY - drag.origY;
    drag.element.style.willChange = 'transform';
    drag.element.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1.04)`;

    for (const conn of drag.connectedEdges) {
      const x1 = (conn.isSource ? drag.pendingX : conn.otherX) + PIN_OFFSET_X;
      const y1 = (conn.isSource ? drag.pendingY : conn.otherY) + PIN_OFFSET_Y;
      const x2 = (conn.isSource ? conn.otherX : drag.pendingX) + PIN_OFFSET_X;
      const y2 = (conn.isSource ? conn.otherY : drag.pendingY) + PIN_OFFSET_Y;
      const { pathD } = calculateYarnStringCurve(x1, y1, x2, y2, conn.isKeyString);
      for (const pathEl of conn.paths) {
        pathEl.setAttribute('d', pathD);
      }
    }
  };

  const resetLiveCardDragVisuals = (drag: NonNullable<typeof cardDragRef.current>) => {
    drag.element.style.willChange = '';
    drag.element.style.transform = `rotate(${drag.tiltDeg}deg)`;
  };

  const flushDragMove = () => {
    if (dragFrameRef.current !== null) {
      cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = null;
    }
    const drag = cardDragRef.current;
    if (drag) {
      resetLiveCardDragVisuals(drag);
      if (drag.hasMoved) {
        onMoveNode(drag.nodeId, drag.pendingX, drag.pendingY);
      }
    }
  };

  const cancelCardDrag = () => {
    if (dragFrameRef.current !== null) {
      cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = null;
    }
    if (cardDragRef.current) {
      resetLiveCardDragVisuals(cardDragRef.current);
    }
    cardDragRef.current = null;
    setActiveDragId(null);
  };

  useEffect(() => () => {
    if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
  }, []);

  useEffect(() => {
    if (isPinching || mode === 'wall') {
      cancelCardDrag();
    }
  }, [isPinching, mode]);

  const stackedNodes = [...placedNodes].sort((a, b) =>
    cardStack.indexOf(a.nodeId) - cardStack.indexOf(b.nodeId));

  const getNodeTypeIcon = (type: string, isAlias: boolean, isUnmasked: boolean) => {
    if (isAlias && !isUnmasked) return <IoGlassesOutline className="text-purple-600" />;
    switch (type) {
      case 'suspect': return <IoPersonOutline className="text-rose-600" />;
      case 'bridge_id': return <IoCallOutline className="text-amber-600" />;
      case 'record_clue': return <IoReceiptOutline className="text-blue-600" />;
      case 'timeline_slot': return <IoTimeOutline className="text-emerald-600" />;
      default: return <IoReceiptOutline className="text-slate-600" />;
    }
  };

  return (
    <>
        {/* 1. Node Cards Layer (z-10, underneath red strings) */}
        {stackedNodes.map(node => {
          const isSelected = selectedNodeId === node.nodeId || activePairing.sourceNodeId === node.nodeId;
          const isAlias = node.type === 'alias';
          const isUnmasked = unmaskedSuspectIds.includes(node.nodeId);
          const hasContradiction = activeContradictions.some(id => id.includes(node.nodeId));
          const sourceApp = node.sourceAppId ? getSourceApp?.(node.sourceAppId) : undefined;
          const avatarName = getProfileName(node);
          const isDraggingThis = activeDragId === node.nodeId;
          const tiltDeg = getCardTiltDeg(node.nodeId);
          const timelineEntries = node.imageSrc && (!node.messages || node.messages.length === 0)
            ? []
            : parseNodeToTimelineEntries(node, rideRouteLookup);
          const isPureMediaCard = Boolean(node.imageSrc) && (!node.conversationId || timelineEntries.length === 0);
          const photoMeta = isPureMediaCard ? extractPhotoMeta(node) : null;
          const hasBody = timelineEntries.length > 0 || isPureMediaCard;

          return (
            <div
              key={node.nodeId}
              data-node-id={node.nodeId}
              onPointerDown={e => {
                edgeTapRef.current = null;
                if (e.button !== 0 || isPinching || mode === 'wall' || isAnimatingRef?.current) return;
                // Don't drag if clicking action buttons
                if ((e.target as HTMLElement).closest('button')) return;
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
                setActiveDragId(node.nodeId);
                setCardStack(previous => [...previous.filter(id => id !== node.nodeId && nodeMap.has(id)), node.nodeId]);
                const connectedEdges: NonNullable<typeof cardDragRef.current>['connectedEdges'] = [];
                const svgEl = svgRef.current;
                if (svgEl) {
                  for (const edge of edges) {
                    if (edge.sourceNodeId !== node.nodeId && edge.targetNodeId !== node.nodeId) continue;
                    const isSource = edge.sourceNodeId === node.nodeId;
                    const otherNode = nodeMap.get(isSource ? edge.targetNodeId : edge.sourceNodeId);
                    if (!otherNode) continue;
                    const group = svgEl.querySelector<SVGGElement>(`[data-edge-id="${CSS.escape ? CSS.escape(edge.edgeId) : edge.edgeId}"]`);
                    if (!group) continue;
                    connectedEdges.push({
                      isSource,
                      otherX: otherNode.x,
                      otherY: otherNode.y,
                      isKeyString: isVerifiedKeyString(edge, verifiedKeyEdgeIdSet),
                      paths: Array.from(group.querySelectorAll<SVGPathElement>('path')),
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
                  connectedEdges,
                };
                try {
                  cardEl.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore if pointer capture is unavailable
                }
              }}
              onPointerMove={e => {
                const tap = edgeTapRef.current;
                if (tap && tap.pointerId === e.pointerId
                  && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > (e.pointerType === 'touch' ? 12 : 6)) {
                  edgeTapRef.current = null;
                }
                const drag = cardDragRef.current;
                if (!drag || drag.nodeId !== node.nodeId || drag.pointerId !== e.pointerId) return;
                if (isPinching || mode === 'wall' || isAnimatingRef?.current) {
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
                const moveThreshold = e.pointerType === 'touch' ? 12 : 6;
                if (!drag.hasMoved) {
                  if (Math.hypot(rawDx, rawDy) <= moveThreshold) return;
                  drag.hasMoved = true;
                }
                const currentZoom = externalViewportRef?.current.zoom ?? zoomRef.current;
                const dx = rawDx / currentZoom;
                const dy = rawDy / currentZoom;
                const clamped = clampCardPosition(drag.origX + dx, drag.origY + dy);
                drag.pendingX = clamped.x;
                drag.pendingY = clamped.y;
                if (dragFrameRef.current === null) {
                  dragFrameRef.current = requestAnimationFrame(() => {
                    dragFrameRef.current = null;
                    const active = cardDragRef.current;
                    if (active) applyLiveCardDrag(active);
                  });
                }
              }}
              onPointerUp={e => {
                const tap = edgeTapRef.current;
                edgeTapRef.current = null;
                if (tap && tap.pointerId === e.pointerId && tap.nodeId === node.nodeId
                  && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= (e.pointerType === 'touch' ? 12 : 6)) {
                  onSelectCard?.(node.nodeId);
                  onSelectNode(node.nodeId);
                  return;
                }
                const drag = cardDragRef.current;
                if (!drag || drag.nodeId !== node.nodeId || drag.pointerId !== e.pointerId) return;
                if (isPinching || mode === 'wall' || isAnimatingRef?.current) {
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
                if (!drag.hasMoved) {
                  // Click / tap selects card and handles pairing
                  onSelectCard?.(node.nodeId);
                  onSelectNode(node.nodeId);
                }
              }}
              onLostPointerCapture={e => {
                const drag = cardDragRef.current;
                if (!drag || drag.nodeId !== node.nodeId || drag.pointerId !== e.pointerId) return;
                cancelCardDrag();
              }}
              onPointerCancel={e => {
                edgeTapRef.current = null;
                const drag = cardDragRef.current;
                if (!drag || drag.nodeId !== node.nodeId || drag.pointerId !== e.pointerId) return;
                cancelCardDrag();
              }}
              className={`corkboard-node-card absolute cursor-grab active:cursor-grabbing transition-shadow duration-150 ${
                isPureMediaCard
                  ? 'rounded-[2px] border bg-[#f0ebe1] p-1.5 pt-2.5 pb-1.5'
                  : 'corkboard-paper-card rounded-[3px] border p-2 pt-[14px]'
              } ${
                isDraggingThis
                  ? 'z-30 border-[#DC2626] shadow-[0_24px_42px_rgba(0,0,0,0.72),0_10px_18px_rgba(0,0,0,0.45)] ring-2 ring-[#EF4444]/75'
                  : isSelected
                  ? 'z-30 border-[#DC2626] ring-2 ring-[#EF4444]/85 shadow-[0_14px_30px_rgba(0,0,0,0.65)]'
                  : isUnmasked && isAlias
                  ? 'z-20 border-[#b91c3c] ring-1 ring-[#c94b5b] shadow-[0_8px_18px_rgba(0,0,0,0.55)]'
                  : hasContradiction
                  ? 'z-20 border-[#ca8a04] ring-1 ring-[#eab308]/80 shadow-[0_8px_18px_rgba(0,0,0,0.55)]'
                  : isPureMediaCard
                  ? 'z-20 border-[#a79f91] shadow-[0_10px_24px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.35)] hover:shadow-[0_14px_28px_rgba(0,0,0,0.7)]'
                  : 'z-20 border-[#9a9080] shadow-[0_8px_18px_rgba(0,0,0,0.55),0_2px_4px_rgba(0,0,0,0.35)] hover:shadow-[0_12px_24px_rgba(0,0,0,0.65)]'
              }`}
              style={{
                width: `${CARD_WIDTH}px`,
                left: `${node.x}px`,
                top: `${node.y}px`,
                transform: isDraggingThis ? 'scale(1.04)' : `rotate(${tiltDeg}deg)`,
                touchAction: 'none',
              }}
            >
              {/* Cold War Masking Tape + Muted Crimson Marker Pin at Top Center */}
              <div className="absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center" style={{ top: PIN_OFFSET_Y - 10 }}>
                <div
                  aria-hidden="true"
                  className="absolute top-1.5 h-2.5 w-10 -rotate-2 rounded-[1px] bg-[#b39c52]/75 shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                />
                <div className={`relative h-5 w-5 rounded-full border flex items-center justify-center transition-transform duration-150 bg-gradient-to-br from-[#c94b5b] via-[#9f1d32] to-[#590d1c] border-[#d48b95]/55 ${
                  isDraggingThis ? 'scale-110 shadow-[0_6px_12px_rgba(0,0,0,0.7)]' : 'shadow-[0_3px_6px_rgba(0,0,0,0.6)]'
                }`}>
                  <div className="absolute top-0.5 left-1 h-1.5 w-1.5 rounded-full bg-white/50" />
                  <div className="h-1 w-1 rounded-full bg-[#090C10]/80 shadow-inner" />
                </div>
                <div className={`w-1.5 h-0.5 bg-black/55 rounded-full -mt-0.5 transition-opacity duration-150 ${
                  isDraggingThis ? 'opacity-30' : 'opacity-100'
                }`} />
              </div>

              {isPureMediaCard ? (
                /* Polaroid Photo/Video Pin in compact 4:3 frame; conversation-pinned media without messages includes header */
                <div data-pinned-photo={node.nodeId} className="relative">
                  {node.conversationId && (
                    <div className="relative mb-1.5 -ml-2.5 flex min-w-0 items-center justify-between gap-1.5 w-[calc(100%+10px)]">
                      <div className="corkboard-sticky-note relative flex min-w-0 items-center gap-1 py-0.5 pl-2 pr-2 -rotate-[1.5deg]">
                        <h4 className="font-handwriting text-note-title text-slate-900 line-clamp-1">
                          {isAlias && isUnmasked ? `[BÓC TRẦN] ${node.label}` : node.label}
                        </h4>
                      </div>
                      {(avatarName || sourceApp) && (() => {
                        const appIcon = sourceApp && (
                          <span
                            className={`flex shrink-0 items-center justify-center overflow-hidden text-white ring-1 ring-black/10 ${avatarName ? 'absolute -right-1.5 -top-1.5 z-10 h-4 w-4 rounded-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.45)]' : 'h-5 w-5 rounded-[4px] shadow-xs'} ${sourceApp.iconAsset ? '' : `bg-gradient-to-br ${sourceApp.themeGradient}`}`}
                            title={sourceApp.displayName}
                            role="img"
                            aria-label={sourceApp.displayName}
                          >
                            {sourceApp.iconAsset ? (
                              <img src={sourceApp.iconAsset} alt="" aria-hidden="true" draggable={false} className="h-full w-full" />
                            ) : <sourceApp.icon className={avatarName ? 'h-2.5 w-2.5' : 'h-3 w-3'} />}
                          </span>
                        );
                        return avatarName ? (
                          <span className="corkboard-film-frame relative z-10 inline-flex shrink-0 flex-col items-center p-[2px] pb-[4px] rotate-2">
                            <ContactAvatar name={avatarName} size={26} shape="square" />
                            {appIcon}
                          </span>
                        ) : appIcon;
                      })()}
                    </div>
                  )}

                  {/* Floating Action Buttons when Polaroid is selected */}
                  <div
                    className={`absolute right-1.5 ${node.conversationId ? 'top-9' : 'top-1.5'} h-6 z-20 flex items-center gap-1 ${isSelected ? '' : 'invisible pointer-events-none'}`}
                    inert={!isSelected}
                  >
                    {onInspectNode && (
                      <button
                        type="button"
                        aria-label="Phóng to"
                        title="Xem đầy đủ"
                        onClick={e => {
                          e.stopPropagation();
                          onInspectNode(node.nodeId);
                        }}
                        className="relative flex h-6 w-6 items-center justify-center rounded-[4px] bg-black/75 hover:bg-[#DC2626] text-white transition-colors active:scale-90 shadow cursor-pointer before:absolute before:-inset-1"
                      >
                        <IoExpandOutline className="text-xs" />
                      </button>
                    )}
                    {node.sourceAppId && (
                      <button
                        type="button"
                        aria-label="Đến chat"
                        title="Đến nguồn ảnh"
                        onClick={e => {
                          e.stopPropagation();
                          onNavigateToSource(node.sourceAppId, node.conversationId || node.recordRefId);
                        }}
                        className="relative flex h-6 w-6 items-center justify-center rounded-[4px] bg-black/75 hover:bg-[#DC2626] text-white transition-colors active:scale-90 shadow cursor-pointer before:absolute before:-inset-1"
                      >
                        <IoNavigateOutline className="text-xs" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Xóa"
                      title="Xóa ảnh"
                      onClick={e => {
                        e.stopPropagation();
                        if (onDeleteCard) onDeleteCard(node.nodeId);
                        else onRemoveNode?.(node.nodeId);
                      }}
                      className="relative flex h-6 w-6 items-center justify-center rounded-[4px] bg-black/75 hover:bg-[#DC2626] text-white transition-colors active:scale-90 shadow cursor-pointer before:absolute before:-inset-1"
                    >
                      <IoTrashOutline className="text-xs" />
                    </button>
                  </div>

                  <div
                    data-media-aspect="4:3"
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-[1px] bg-[#1C1C1E]"
                  >
                    <EvidenceMediaFrame
                      imageSrc={node.imageSrc}
                      imagePosition={node.imagePosition}
                      imageAspect={node.imageAspect}
                      isVideo={node.isVideo}
                      videoDuration={node.videoDuration}
                      videoUrl={node.videoUrl}
                      label={node.label}
                      clipIdPrefix={`polaroid-${node.nodeId}`}
                      fit="cover"
                    />
                  </div>

                  {photoMeta && (
                    <div
                      data-pinned-photo-meta={node.nodeId}
                      className="mt-1.5 space-y-0.5 px-0.5 font-handwriting text-note-meta text-slate-700 leading-snug"
                    >
                      {photoMeta.dateTimeText && (
                        <div className="flex items-start gap-1">
                          <IoTimeOutline className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
                          <span className="min-w-0 truncate">{photoMeta.dateTimeText}</span>
                        </div>
                      )}
                      {photoMeta.locationText && (
                        <div className="flex items-start gap-1">
                          <IoLocationOutline className="mt-0.5 h-3 w-3 shrink-0 text-[#DC2626]" aria-hidden="true" />
                          <span className={`min-w-0 break-words ${isSelected ? '' : 'line-clamp-2'}`}>{photoMeta.locationText}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* Top Bar: Yellow Sticky Note Title on Left, Film-Framed Avatar with App Icon Badge on Right, and Action Buttons */
                <div className={`relative min-h-[32px] ${hasBody ? 'pb-1' : 'pb-0.5'}`}>
                  <div
                    className="relative -ml-3 -mt-1 flex min-w-0 items-center justify-between gap-1.5 w-[calc(100%+12px)]"
                    style={isSelected ? {
                      WebkitMaskImage: `linear-gradient(to right, black calc(100% - ${node.sourceAppId ? 84 : 52}px), transparent calc(100% - ${node.sourceAppId ? 54 : 24}px))`,
                      maskImage: `linear-gradient(to right, black calc(100% - ${node.sourceAppId ? 84 : 52}px), transparent calc(100% - ${node.sourceAppId ? 54 : 24}px))`,
                    } : undefined}
                  >
                    <div className="corkboard-sticky-note relative flex min-w-0 items-center gap-1 py-0.5 pl-2 pr-2 -rotate-[1.5deg]">
                      {!avatarName && !sourceApp && (
                        <span className="shrink-0 text-xs">{getNodeTypeIcon(node.type, isAlias, isUnmasked)}</span>
                      )}
                      <h4 className="font-handwriting text-note-title text-slate-900 line-clamp-2">
                        {isAlias && isUnmasked
                          ? `[BÓC TRẦN] ${node.label}`
                          : node.label}
                      </h4>
                    </div>

                    {(avatarName || sourceApp) && (() => {
                      // Source app shows as a small badge on the profile picture's top-right corner (alone when there is no picture).
                      const appIcon = sourceApp && (
                        <span
                          className={`flex shrink-0 items-center justify-center overflow-hidden text-white ring-1 ring-black/10 ${avatarName ? 'absolute -right-1.5 -top-1.5 z-10 h-4 w-4 rounded-[4px] shadow-[0_1px_3px_rgba(0,0,0,0.45)]' : 'h-5 w-5 rounded-[4px] shadow-xs'} ${sourceApp.iconAsset ? '' : `bg-gradient-to-br ${sourceApp.themeGradient}`}`}
                          title={sourceApp.displayName}
                          role="img"
                          aria-label={sourceApp.displayName}
                        >
                          {sourceApp.iconAsset ? (
                            <img src={sourceApp.iconAsset} alt="" aria-hidden="true" draggable={false} className="h-full w-full" />
                          ) : <sourceApp.icon className={avatarName ? 'h-2.5 w-2.5' : 'h-3 w-3'} />}
                        </span>
                      );
                      return avatarName ? (
                        <span className="corkboard-film-frame relative z-10 inline-flex shrink-0 flex-col items-center p-[2px] pb-[4px] rotate-2">
                          <ContactAvatar name={avatarName} size={26} shape="square" />
                          {appIcon}
                        </span>
                      ) : appIcon;
                    })()}
                  </div>

                  {/* Card-level Action Buttons: Exactly two buttons [Đến chat] and [Xóa] */}
                  <div
                    className={`absolute right-0 top-0 h-6 z-20 flex items-center gap-1 ${isSelected ? '' : 'invisible pointer-events-none'}`}
                    inert={!isSelected}
                  >
                    {/* Đến chat / Go to conversation button */}
                    {node.sourceAppId && (
                      <button
                        type="button"
                        aria-label="Đến chat"
                        title="Đến chat"
                        onClick={e => {
                          e.stopPropagation();
                          onNavigateToSource(node.sourceAppId, node.conversationId || node.recordRefId);
                        }}
                        className="relative flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#D5DDE5] hover:bg-[#DC2626] hover:text-white text-slate-700 transition-colors active:scale-90 shadow-xs cursor-pointer before:absolute before:-inset-2"
                      >
                        <IoNavigateOutline className="text-xs" />
                      </button>
                    )}

                    {/* Xóa thẻ button */}
                    <button
                      type="button"
                      aria-label="Xóa"
                      title="Xóa thẻ"
                      onClick={e => {
                        e.stopPropagation();
                        if (onDeleteCard) onDeleteCard(node.nodeId);
                        else onRemoveNode?.(node.nodeId);
                      }}
                      className="relative flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#D5DDE5] hover:bg-[#DC2626] hover:text-white text-slate-700 transition-colors active:scale-90 shadow-xs cursor-pointer before:absolute before:-inset-2"
                    >
                      <IoTrashOutline className="text-xs" />
                    </button>
                  </div>
                </div>
              )}

              {/* Card Body: Reusable Left-Hand Vertical Timeline Rail */}
              {timelineEntries.length > 0 && (
                <div className="pt-0.5">
                  <ClueTimelineRail
                    entries={timelineEntries}
                    isSelected={isSelected}
                    truncateLongEntries
                    hideEntryMedia={isPureMediaCard}
                    onInspectEntry={onInspectNode ? (entryId) => onInspectNode(node.nodeId, entryId) : undefined}
                    className="font-handwriting"
                    onDeleteItem={onDeleteMessage ? (msgId) => onDeleteMessage(node.nodeId, msgId) : undefined}
                  />
                </div>
              )}

              {/* Special Status Stamped Tags */}
              {isAlias && isUnmasked && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] bg-rose-100 border border-rose-300 px-1.5 py-0.5 font-handwriting text-note-badge uppercase text-rose-800">
                  <span>Khớp danh tính</span>
                </div>
              )}
              {hasContradiction && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-[2px] bg-yellow-100 border border-yellow-400 px-1.5 py-0.5 font-handwriting text-note-badge uppercase text-yellow-900">
                  <IoFlashOutline className="text-[10px] shrink-0 text-amber-700" />
                  <span>Mâu thuẫn</span>
                </div>
              )}
            </div>
          );
        })}

        {/* 2. SVG Red String Layer Rendered ON TOP of Notes (z-30) */}
        <svg
          ref={svgRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
          style={{ overflow: 'visible' }}
        >
          {edges.map(edge => {
            const source = nodeMap.get(edge.sourceNodeId);
            const target = nodeMap.get(edge.targetNodeId);
            if (!source || !target) return null;

            // Connect lines DIRECTLY from the pushpins (top center of the card)
            const x1 = source.x + PIN_OFFSET_X;
            const y1 = source.y + PIN_OFFSET_Y;
            const x2 = target.x + PIN_OFFSET_X;
            const y2 = target.y + PIN_OFFSET_Y;

            const isKeyString = isVerifiedKeyString(edge, verifiedKeyEdgeIdSet);
            const isSelected = selectedEdgeId === edge.edgeId;
            const { pathD } = calculateYarnStringCurve(x1, y1, x2, y2, isKeyString);

            // Simplified 2-type yarn mapping against dark walnut cork:
            // - Verified key / smoking-gun link (counted in top-right X/Y pill): classic detective red #DC2626, solid
            // - Neutral (non-key supporting & speculative connections): amber gold #FBBF24, solid
            const stringStroke = isKeyString ? '#DC2626' : '#FBBF24';

            const strokeWidth = isSelected ? '2.75' : '2';

            const strokeOpacity = isSelected ? 0.85 : 0.55;

            return (
              <g
                key={edge.edgeId}
                data-edge-id={edge.edgeId}
                className="corkboard-string pointer-events-auto cursor-pointer"
                onClick={event => {
                  event.stopPropagation();
                  onSelectEdge(edge.edgeId);
                }}
                onDoubleClick={event => {
                  event.stopPropagation();
                  onSeverEdge(edge.edgeId);
                }}
              >
                {/* Hit area for tapping string */}
                <path
                  d={pathD}
                  stroke="transparent"
                  strokeWidth="24"
                  fill="none"
                />
                {/* Natural vector drop shadow */}
                <path
                  d={pathD}
                  stroke="#140905"
                  strokeWidth={strokeWidth}
                  strokeOpacity={0.18}
                  fill="none"
                  strokeLinecap="round"
                  transform="translate(0.75, 1.25)"
                />
                {/* Slender Detective Yarn */}
                <path
                  d={pathD}
                  stroke={stringStroke}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>
    </>
  );
});

export const CorkboardCanvas: React.FC<CorkboardCanvasProps> = ({
  viewport,
  viewportRef: externalViewportRef,
  isAnimatingRef,
  planeRef,
  surfaceRef,
  mode = 'focus',
  isOpen: _isOpen = true,
  ...contentsProps
}) => {
  const { placedNodes, activePairing, selectedEdgeId, onSelectCard, onSelectEdge, onSeverEdge, onCancelPairing } = contentsProps;
  const zoomRef = useRef(viewport.zoom);
  useLayoutEffect(() => {
    zoomRef.current = externalViewportRef?.current.zoom ?? viewport.zoom;
  }, [externalViewportRef, viewport.zoom]);
  const planeStyle: React.CSSProperties = {
    left: '50%',
    top: '50%',
    transformOrigin: '0 0',
    transform: formatCorkboardTransform(viewport),
    // Permanently promoted: dropping the layer after each pan/zoom/flight made cards flash for a frame.
    willChange: 'transform',
  };
  const planeSizeStyle: React.CSSProperties = {
    width: `${CANVAS_WIDTH}px`,
    height: `${CANVAS_HEIGHT}px`,
    zoom: viewport.zoom,
  };
  // Surface plane never uses CSS zoom: it scales purely on the GPU from a fixed 1800x1200 img
  // so zooming never invalidates GPU tiles or causes black-tile checkerboarding on mobile.
  const surfaceStyle: React.CSSProperties = {
    left: '50%',
    top: '50%',
    transformOrigin: '0 0',
    transform: formatSurfaceTransform(viewport),
    willChange: 'transform',
  };
  const surfaceSizeStyle: React.CSSProperties = {
    width: `${CANVAS_WIDTH}px`,
    height: `${CANVAS_HEIGHT}px`,
  };
  return (
    <div
      data-board-mode={mode}
      className={`notebook-cardboard isolate relative w-full h-full overflow-hidden select-none ${mode === 'wall' ? 'cursor-zoom-in' : 'cursor-grab active:cursor-grabbing'}`}
      onClick={() => {
        onSelectCard?.(null);
        onSelectEdge?.(null);
      }}
    >
      {/* Clean, neat dark detective office wall behind the evidence board (portrait mobile-first, 16:9 desktop) */}
      <picture className="pointer-events-none absolute inset-0 z-0 block h-full w-full select-none">
        <source media="(min-aspect-ratio: 1/1)" srcSet={detectiveOfficeWallDesktopUrl} />
        <img
          src={detectiveOfficeWallUrl}
          width={768}
          height={1376}
          alt=""
          draggable={false}
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      </picture>

      {/* Overhead Cold War Fluorescent Lamp Highlight: neon bar & subtle wall wash behind board (z-[4], hidden in focus mode) */}
      <FluorescentLampHighlight />

      {/* Focus view: dims the office wall and overhead lamp behind the board (opacity fade only) */}
      <div aria-hidden="true" className="notebook-wall-veil pointer-events-none absolute inset-0 z-[5]" />

      {/* Chalkboard surface + physical 4-rail mitered dark brown wooden frame: moves forward in front of the wall & lamp */}
      <div ref={surfaceRef} aria-hidden="true" className="pointer-events-none absolute z-[10]" style={surfaceStyle}>
        <div className="notebook-board-surface" style={surfaceSizeStyle}>
          <div className="notebook-board-frame">
            <div className="notebook-board-rail-top" />
            <div className="notebook-board-rail-bottom" />
            <div className="notebook-board-rail-left" />
            <div className="notebook-board-rail-right" />
          </div>
          <div className="notebook-board-recess">
            <img
              src={chalkboardBoardUrl}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              alt=""
              draggable={false}
              decoding="async"
              className="block h-full w-full select-none"
            />
          </div>
        </div>
      </div>

      {/* Empty State Overlay: quiet, compact dark hint above the dock so the wooden-framed board stays unobstructed */}
      {placedNodes.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-24 z-20 flex justify-center">
          <div className="flex max-w-[300px] items-center gap-2.5 rounded-[8px] border border-slate-700/60 bg-[#0D1219]/95 px-3.5 py-2.5 text-left shadow-xl">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] border border-slate-700/70 bg-slate-800/80 text-[#FB7185] text-base">
              <IoBookOutline />
            </div>
            <div className="min-w-0">
              <h3 className="font-sans text-ios-caption-2 font-bold text-[#F1F5F9] uppercase tracking-wider">
                Chưa có manh mối nào
              </h3>
              <p className="mt-0.5 font-sans text-ios-caption-2 text-slate-300/90 leading-snug">
                <strong className="text-white">Nhấn giữ</strong> nội dung đáng ngờ để ghim lên bảng.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pairing Banner Indicator: sits under the stats pill (36px tall at the system top inset) and lets taps
          fall through to the cards below; only the cancel button takes pointer events. */}
      {activePairing.sourceNodeId && (
        <div
          data-pairing-banner
          style={{ top: 'calc(max(6px, var(--phone-system-top, 59px)) + 50px)' }}
          className="pointer-events-none absolute left-3 right-3 z-40 flex items-center justify-between rounded-[6px] bg-[#0D1219]/95 border border-[#E11D48]/55 p-2.5 px-3.5 text-ios-caption-1 font-semibold text-[#F1F5F9] shadow-2xl"
        >
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#E11D48] animate-pulse shrink-0" />
            <span className="font-sans uppercase tracking-wide">ĐANG NỐI DÂY: Chạm thẻ thứ hai để kết nối...</span>
          </span>
          <button
            type="button"
            onClick={onCancelPairing}
            className="pointer-events-auto flex items-center gap-1 rounded-[4px] bg-[#E11D48] hover:bg-[#BE123C] px-2.5 py-1 text-ios-caption-2 text-white active:scale-95 cursor-pointer"
          >
            <IoCloseOutline className="text-base" /> Huỷ
          </button>
        </div>
      )}

      {/* Zoomable & Pannable Virtual Plane (GPU transform during gestures, crisp CSS zoom when settled) */}
      <div ref={planeRef} className="absolute z-[12]" style={planeStyle}>
        <div className="relative" style={planeSizeStyle}>
          <CorkboardContents
            {...contentsProps}
            viewportRef={externalViewportRef}
            isAnimatingRef={isAnimatingRef}
            mode={mode}
            zoomRef={zoomRef}
          />
        </div>
      </div>

      {/* Subtle screen-fixed edge vignette */}
      <div aria-hidden="true" className="notebook-board-shade pointer-events-none absolute inset-0 z-[15]" />

      {/* Selected Edge Action Popover */}
      {selectedEdgeId && (
        <div className="corkboard-control-dock absolute bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-[6px] bg-[#0D1219]/96 border border-slate-700/85 p-1.5 pl-3.5 shadow-2xl">
          <span className="font-sans text-ios-caption-1 font-medium text-[#F1F5F9] whitespace-nowrap">Đã chọn sợi dây</span>
          <button
            type="button"
            onClick={() => onSeverEdge(selectedEdgeId)}
            className="flex min-h-[36px] items-center gap-1 rounded-[4px] bg-[#E11D48] hover:bg-[#BE123C] px-3 py-1.5 font-sans text-ios-caption-2 font-bold uppercase text-white shadow active:scale-95 cursor-pointer"
          >
            <IoCutOutline className="text-sm" /> Cắt dây
          </button>
          <button
            type="button"
            aria-label="Bỏ chọn sợi dây"
            onClick={() => onSelectEdge(null)}
            className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-slate-800 hover:bg-slate-700 text-[#F1F5F9] cursor-pointer"
          >
            <IoCloseOutline className="text-base" />
          </button>
        </div>
      )}
    </div>
  );
};
