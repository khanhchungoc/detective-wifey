import React, { memo, useLayoutEffect, useMemo, useRef } from 'react';
import type { AppDefinition } from '../../../shared/contracts/app-contracts';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../graphEngine';
import { formatCorkboardTransform, formatSurfaceTransform } from '../useCorkboardGestures';
import chalkboardBoardUrl from '../assets/chalkboard-board.webp';
import detectiveOfficeWallUrl from '../assets/detective-office-wall.webp';
import detectiveOfficeWallDesktopUrl from '../assets/detective-office-wall-desktop.webp';
import type { CorkboardViewport, PlacedNode, PairingState } from '../types';
import type { CaseGraphEdge } from '../../../shared/contracts/knowledge-graph';
import type { ResolvedRideRouteCardData } from '../../../shared/map/tripRouteResolver';
import { EmptyBoardNote, PairingNote, StringTag } from './board/BoardOverlays';
import { EvidenceCard } from './board/EvidenceCard';
import { KeyMatch } from './board/KeyMatch';
import { LooseString } from './board/LooseString';
import { StringLayer } from './board/StringLayer';
import { useCardDrag } from './board/useCardDrag';
import './board/board-items.css';

export { CARD_WIDTH, PIN_OFFSET_X, PIN_OFFSET_Y } from '../graphEngine';

function getCardTiltDeg(nodeId: string): number {
  let hash = 0;
  for (let i = 0; i < nodeId.length; i++) {
    hash = (hash * 31 + nodeId.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 29) - 14) / 10;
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

  const svgRef = useRef<SVGSVGElement>(null);
  const isKeyEdge = (edge: CaseGraphEdge) => isVerifiedKeyString(edge, verifiedKeyEdgeIdSet);

  const { activeDragId, cardStack, getDragHandlers } = useCardDrag({
    edges,
    nodeMap,
    isKeyEdge,
    svgRef,
    zoomRef,
    viewportRef: externalViewportRef,
    isAnimatingRef,
    isPinching,
    mode,
    onSelectNode,
    onSelectCard,
    onMoveNode,
  });

  const stackedNodes = [...placedNodes].sort((a, b) =>
    cardStack.indexOf(a.nodeId) - cardStack.indexOf(b.nodeId));
  const pairingSource = activePairing.sourceNodeId ? nodeMap.get(activePairing.sourceNodeId) : undefined;

  return (
    <>
      {/* 1. Node cards (z-20, under the yarn) */}
      {stackedNodes.map(node => {
        const tiltDeg = getCardTiltDeg(node.nodeId);
        return (
          <EvidenceCard
            key={node.nodeId}
            node={node}
            tiltDeg={tiltDeg}
            isSelected={selectedNodeId === node.nodeId || activePairing.sourceNodeId === node.nodeId}
            isDragging={activeDragId === node.nodeId}
            isUnmasked={unmaskedSuspectIds.includes(node.nodeId)}
            hasContradiction={activeContradictions.some(id => id.includes(node.nodeId))}
            sourceApp={node.sourceAppId ? getSourceApp?.(node.sourceAppId) : undefined}
            rideRouteLookup={rideRouteLookup}
            dragHandlers={getDragHandlers(node, tiltDeg)}
            onInspectNode={onInspectNode}
            onNavigateToSource={onNavigateToSource}
            onDelete={() => {
              if (onDeleteCard) onDeleteCard(node.nodeId);
              else onRemoveNode?.(node.nodeId);
            }}
            onDeleteMessage={onDeleteMessage}
          />
        );
      })}

      {/* 2. Yarn layer on top of the notes (z-30) */}
      <StringLayer
        svgRef={svgRef}
        edges={edges}
        nodeMap={nodeMap}
        isKeyEdge={isKeyEdge}
        selectedEdgeId={selectedEdgeId}
        onSelectEdge={onSelectEdge}
        onSeverEdge={onSeverEdge}
      />
      {pairingSource && mode === 'focus' && <LooseString source={pairingSource} />}
      <KeyMatch verifiedKeyEdgeIds={verifiedKeyEdgeIds} edges={edges} nodeMap={nodeMap} />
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

      {placedNodes.length === 0 && <EmptyBoardNote />}

      {activePairing.sourceNodeId && <PairingNote onCancel={onCancelPairing} />}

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

      {selectedEdgeId && (
        <StringTag onCut={() => onSeverEdge(selectedEdgeId)} onClear={() => onSelectEdge(null)} />
      )}
    </div>
  );
};
