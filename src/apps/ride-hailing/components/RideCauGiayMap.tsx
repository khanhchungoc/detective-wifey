import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  IoAdd,
  IoChevronBack,
  IoCompassOutline,
  IoLocateOutline,
  IoNavigate,
  IoRemove,
} from 'react-icons/io5';
import { StoryEvidenceTarget, type UniversalEvidenceItem } from '../../../features/investigation';
import { buildRouteStopEvidenceItem, buildTripEvidenceItem } from '../data';
import {
  CAU_GIAY_CITY_BLOCKS,
  CAU_GIAY_DECORATIVE_LINES,
  CAU_GIAY_EDGES,
  CAU_GIAY_NODES,
  CAU_GIAY_POLYGONS,
  CAU_GIAY_STREET_LABELS,
  CAU_GIAY_WATERWAYS,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../../../shared/map/cauGiayGraph';
import type { RoadTier, RoutePoint } from '../../../shared/map/types';
import type { RideTrip } from '../types';

interface CameraState {
  panX: number;
  panY: number;
  zoom: number;
}

interface ViewportSize {
  width: number;
  height: number;
}

interface RideCauGiayMapProps {
  trip: RideTrip;
  caseId: string;
  onBack: () => void;
  onTriggerEvidence: (item: UniversalEvidenceItem) => void;
}

const DEFAULT_VIEWPORT: ViewportSize = { width: 375, height: 390 };
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.6;
const EDGE_SWIPE_GUARD_PX = 28;

const NODE_BY_ID = new Map(CAU_GIAY_NODES.map((node) => [node.id, node]));

const ROAD_CASING_STYLE: Record<RoadTier, { width: number; color: string }> = {
  highway: { width: 15, color: '#D3C7B3' },
  primary: { width: 11.5, color: '#CFD6DC' },
  secondary: { width: 8.5, color: '#D7DDE2' },
  alley: { width: 5.5, color: '#DFE4E8' },
};

const ROAD_FILL_STYLE: Record<RoadTier, { width: number; color: string }> = {
  highway: { width: 11.5, color: '#F5E7CE' },
  primary: { width: 9, color: '#FFFFFF' },
  secondary: { width: 6.5, color: '#FFFFFF' },
  alley: { width: 3.6, color: '#FFFFFF' },
};

const SECONDARY_LANDMARK_IDS = new Set([
  'an_binh',
  'dt_minhan',
  'keangnam',
  'nk_45',
  'xt_165',
  'sieu_thi',
  'san_bong',
]);

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pointsToSvgPath(points: ReadonlyArray<RoutePoint>): string {
  if (points.length === 0) return '';
  return points
    .map((pt, index) => `${index === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
}

function tuplePointsToSvgPath(points: ReadonlyArray<readonly [number, number]>): string {
  if (points.length === 0) return '';
  return points
    .map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ');
}

function computeFittedCamera(
  bounds: RideTrip['route']['bounds'],
  viewport: ViewportSize,
): CameraState {
  const padLeft = 88;
  const padRight = 88;
  const padTop = 108;
  const padBottom = 52;
  const usableW = Math.max(120, viewport.width - padLeft - padRight);
  const usableH = Math.max(110, viewport.height - padTop - padBottom);

  const spanX = Math.max(170, bounds.maxX - bounds.minX);
  const spanY = Math.max(170, bounds.maxY - bounds.minY);
  const fitZoom = clamp(Math.min(usableW / spanX, usableH / spanY), MIN_ZOOM, 1.32);

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  const targetScreenCenterX = padLeft + usableW / 2;
  const targetScreenCenterY = padTop + usableH / 2;

  return {
    zoom: fitZoom,
    panX: targetScreenCenterX - centerX * fitZoom,
    panY: targetScreenCenterY - centerY * fitZoom,
  };
}

function clampCamera(camera: CameraState, viewport: ViewportSize): CameraState {
  const zoom = clamp(camera.zoom, MIN_ZOOM, MAX_ZOOM);
  const mapW = MAP_WIDTH * zoom;
  const mapH = MAP_HEIGHT * zoom;
  const marginX = Math.min(140, viewport.width * 0.4);
  const marginY = Math.min(140, viewport.height * 0.4);

  const minPanX = viewport.width - mapW - marginX;
  const maxPanX = marginX;
  const minPanY = viewport.height - mapH - marginY;
  const maxPanY = marginY;

  return {
    zoom,
    panX: clamp(camera.panX, Math.min(minPanX, maxPanX), Math.max(minPanX, maxPanX)),
    panY: clamp(camera.panY, Math.min(minPanY, maxPanY), Math.max(minPanY, maxPanY)),
  };
}

function headingDegrees(points: ReadonlyArray<RoutePoint>): number {
  if (points.length < 2) return -45;
  const dx = points[1].x - points[0].x;
  const dy = points[1].y - points[0].y;
  // IoNavigate default icon points roughly top-right (-45 deg).
  return (Math.atan2(dy, dx) * 180) / Math.PI + 45;
}

export const RideCauGiayMap: React.FC<RideCauGiayMapProps> = ({
  trip,
  caseId,
  onBack,
  onTriggerEvidence,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const mapLayerRef = useRef<HTMLDivElement>(null);
  const overlayLayerRef = useRef<HTMLDivElement>(null);

  const viewportSizeRef = useRef<ViewportSize>(DEFAULT_VIEWPORT);
  const [viewportSize, setViewportSize] = useState<ViewportSize>(DEFAULT_VIEWPORT);
  const [isGesturing, setIsGesturing] = useState(false);
  const hasInteractedRef = useRef(false);

  const initialCamera = useMemo(
    () => computeFittedCamera(trip.route.bounds, DEFAULT_VIEWPORT),
    [trip.route.bounds],
  );
  const [camera, setCamera] = useState<CameraState>(initialCamera);
  const cameraRef = useRef<CameraState>(initialCamera);
  cameraRef.current = camera;

  const rAFRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);

  const touchPointsRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldCenterX: number;
    worldCenterY: number;
    screenCenterX: number;
    screenCenterY: number;
  } | null>(null);
  const cachedRectRef = useRef<{ left: number; top: number }>({ left: 0, top: 0 });
  const isEdgeSwipingRef = useRef(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const applyCameraToDom = useCallback((next: CameraState) => {
    const mapLayer = mapLayerRef.current;
    const overlayLayer = overlayLayerRef.current;
    if (mapLayer) {
      mapLayer.style.transform = `translate(${next.panX.toFixed(2)}px, ${next.panY.toFixed(2)}px) scale(${next.zoom.toFixed(4)})`;
    }
    if (overlayLayer) {
      overlayLayer.style.transform = `translate(${next.panX.toFixed(2)}px, ${next.panY.toFixed(2)}px)`;
      const markers = overlayLayer.querySelectorAll<HTMLElement>('[data-world-x]');
      for (const el of markers) {
        const wx = Number(el.dataset.worldX || 0);
        const wy = Number(el.dataset.worldY || 0);
        el.style.transform = `translate(${(wx * next.zoom).toFixed(2)}px, ${(wy * next.zoom).toFixed(2)}px)`;
      }
    }
  }, []);

  const scheduleCameraFrame = useCallback(
    (next: CameraState, commit = false) => {
      const clamped = clampCamera(next, viewportSizeRef.current);
      cameraRef.current = clamped;
      if (commit) {
        if (rAFRef.current !== null) {
          cancelAnimationFrame(rAFRef.current);
          rAFRef.current = null;
        }
        applyCameraToDom(clamped);
        setCamera(clamped);
        return;
      }
      if (rAFRef.current !== null) return;
      rAFRef.current = requestAnimationFrame(() => {
        rAFRef.current = null;
        applyCameraToDom(cameraRef.current);
      });
    },
    [applyCameraToDom],
  );

  // Refit map when switching trips.
  useEffect(() => {
    hasInteractedRef.current = false;
    const fitted = computeFittedCamera(trip.route.bounds, viewportSizeRef.current);
    cameraRef.current = fitted;
    applyCameraToDom(fitted);
    setCamera(fitted);
  }, [applyCameraToDom, trip.id, trip.route.bounds]);

  // Track viewport size without polling during pointer move.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    const updateSize = (width: number, height: number) => {
      if (width < 40 || height < 40) return;
      const nextSize = { width, height };
      viewportSizeRef.current = nextSize;
      setViewportSize(nextSize);
      if (!hasInteractedRef.current) {
        const fitted = computeFittedCamera(trip.route.bounds, nextSize);
        cameraRef.current = fitted;
        applyCameraToDom(fitted);
        setCamera(fitted);
      }
    };
    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [applyCameraToDom, trip.route.bounds]);

  // Cleanup any pending animation frame on unmount.
  useEffect(
    () => () => {
      if (rAFRef.current !== null) cancelAnimationFrame(rAFRef.current);
    },
    [],
  );

  const zoomAroundCenter = useCallback(
    (factor: number, clientOffsetX?: number, clientOffsetY?: number, commit = true) => {
      hasInteractedRef.current = true;
      const cur = cameraRef.current;
      const vs = viewportSizeRef.current;
      const cx = clientOffsetX ?? vs.width / 2;
      const cy = clientOffsetY ?? vs.height / 2;
      const nextZoom = clamp(cur.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (Math.abs(nextZoom - cur.zoom) < 0.001) return;
      const worldX = (cx - cur.panX) / cur.zoom;
      const worldY = (cy - cur.panY) / cur.zoom;
      scheduleCameraFrame(
        {
          zoom: nextZoom,
          panX: cx - worldX * nextZoom,
          panY: cy - worldY * nextZoom,
        },
        commit,
      );
    },
    [scheduleCameraFrame],
  );

  const handleRecenter = useCallback(() => {
    hasInteractedRef.current = false;
    const fitted = computeFittedCamera(trip.route.bounds, viewportSizeRef.current);
    scheduleCameraFrame(fitted, true);
  }, [scheduleCameraFrame, trip.route.bounds]);

  // Attach native non-passive wheel listener for smooth desktop zoom.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof el.addEventListener !== 'function') return undefined;
    let settleTimer: number | undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const rect = el.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * 0.0022);
      // Paint once per frame during the scroll, then update React state once at the end.
      zoomAroundCenter(factor, event.clientX - rect.left, event.clientY - rect.top, false);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => scheduleCameraFrame(cameraRef.current, true), 120);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.clearTimeout(settleTimer);
      el.removeEventListener('wheel', onWheel);
    };
  }, [scheduleCameraFrame, zoomAroundCenter]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;

    const rect = event.currentTarget.getBoundingClientRect();
    cachedRectRef.current = { left: rect.left, top: rect.top };

    // Keep left-edge strip free so SlideStackView edge swipe-back works cleanly.
    if (event.clientX - rect.left <= EDGE_SWIPE_GUARD_PX) {
      return;
    }

    event.stopPropagation();

    if (event.pointerType === 'touch') {
      touchPointsRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touchPointsRef.current.size === 2) {
        dragRef.current = null;
        setIsGesturing(true);
        const [p1, p2] = [...touchPointsRef.current.values()];
        const scX = (p1.x + p2.x) / 2 - rect.left;
        const scY = (p1.y + p2.y) / 2 - rect.top;
        const cur = cameraRef.current;
        pinchRef.current = {
          startDist: Math.max(12, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
          startZoom: cur.zoom,
          worldCenterX: (scX - cur.panX) / cur.zoom,
          worldCenterY: (scY - cur.panY) / cur.zoom,
          screenCenterX: scX,
          screenCenterY: scY,
        };
        return;
      }
    }

    if (event.pointerType === 'mouse' && event.button !== 0) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPanX: cameraRef.current.panX,
      startPanY: cameraRef.current.panY,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' && touchPointsRef.current.has(event.pointerId)) {
      touchPointsRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touchPointsRef.current.size === 2 && pinchRef.current) {
        event.stopPropagation();
        hasInteractedRef.current = true;
        const [p1, p2] = [...touchPointsRef.current.values()];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const pinch = pinchRef.current;
        const nextZoom = clamp(pinch.startZoom * (dist / pinch.startDist), MIN_ZOOM, MAX_ZOOM);
        const scX = (p1.x + p2.x) / 2 - cachedRectRef.current.left;
        const scY = (p1.y + p2.y) / 2 - cachedRectRef.current.top;
        scheduleCameraFrame({
          zoom: nextZoom,
          panX: scX - pinch.worldCenterX * nextZoom,
          panY: scY - pinch.worldCenterY * nextZoom,
        });
        return;
      }
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const slop = event.pointerType === 'touch' ? 8 : 4;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < slop) return;
      drag.moved = true;
      hasInteractedRef.current = true;
      setIsGesturing(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on virtual events
      }
    }
    if (event.pointerType !== 'touch') {
      event.stopPropagation();
    }
    scheduleCameraFrame({
      zoom: cameraRef.current.zoom,
      panX: drag.startPanX + dx,
      panY: drag.startPanY + dy,
    });
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') {
      touchPointsRef.current.delete(event.pointerId);
      if (touchPointsRef.current.size < 2 && pinchRef.current) {
        pinchRef.current = null;
        setIsGesturing(false);
        scheduleCameraFrame(cameraRef.current, true);
      }
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore capture errors
    }

    if (drag.moved) {
      event.stopPropagation();
      setIsGesturing(false);
      scheduleCameraFrame(cameraRef.current, true);
      return;
    }

    // Double-tap on empty map space toggles zoom cleanly.
    const target = event.target as HTMLElement;
    if (!target.closest('button, [data-evidence-target="true"]')) {
      const now = Date.now();
      const prev = lastTapRef.current;
      if (prev && now - prev.time < 360 && Math.hypot(event.clientX - prev.x, event.clientY - prev.y) < 42) {
        lastTapRef.current = null;
        const offsetX = event.clientX - cachedRectRef.current.left;
        const offsetY = event.clientY - cachedRectRef.current.top;
        if (cameraRef.current.zoom > 1.35) {
          handleRecenter();
        } else {
          zoomAroundCenter(1.45, offsetX, offsetY);
        }
      } else {
        lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
      }
    }
  };

  // Road geometries are computed once, so panning only moves the finished map.
  // The map gets its own GPU layers only during a drag or pinch. Permanent layers (also through
  // translate3d) make the swipe-home animation stutter on phones.
  const roadSegments = useMemo(
    () =>
      CAU_GIAY_EDGES.map((edge, idx) => {
        const fromNode = NODE_BY_ID.get(edge.from);
        const toNode = NODE_BY_ID.get(edge.to);
        if (!fromNode || !toNode) return null;
        const pts: Array<readonly [number, number]> = [
          [fromNode.x, fromNode.y],
          ...(edge.via ?? []),
          [toNode.x, toNode.y],
        ];
        return {
          id: `road-${idx}`,
          tier: edge.tier,
          d: tuplePointsToSvgPath(pts),
        };
      }).filter((item): item is { id: string; tier: RoadTier; d: string } => item !== null),
    [],
  );

  const decorativeRoadSegments = useMemo(
    () =>
      CAU_GIAY_DECORATIVE_LINES.map((road) => ({
        id: road.id,
        tier: road.tier,
        d: tuplePointsToSvgPath(road.points),
      })),
    [],
  );

  const activeStopIds = useMemo(
    () => new Set(trip.route.stops.map((stop) => stop.nodeId)),
    [trip.route.stops],
  );

  const secondaryLandmarks = useMemo(
    () =>
      CAU_GIAY_NODES.filter(
        (node) =>
          node.landmark &&
          SECONDARY_LANDMARK_IDS.has(node.id) &&
          !activeStopIds.has(node.id),
      ),
    [activeStopIds],
  );

  const navOrigin = useMemo(() => {
    const firstLeg = trip.route.approachLeg ?? trip.route.primaryLeg;
    const originPoint = firstLeg.points[0] ?? {
      x: trip.route.stops[0]?.x ?? 500,
      y: trip.route.stops[0]?.y ?? 500,
    };
    return {
      x: originPoint.x,
      y: originPoint.y,
      angle: headingDegrees(firstLeg.points),
      showSeparateDisc: Boolean(trip.route.approachLeg),
    };
  }, [trip.route.approachLeg, trip.route.primaryLeg, trip.route.stops]);

  const tripEvidenceItem = useMemo(
    () => buildTripEvidenceItem(trip, caseId),
    [trip, caseId],
  );

  return (
    <div
      ref={viewportRef}
      data-cau-giay-map="true"
      aria-label={`Bản đồ tuyến đường Quận Cầu Giấy từ ${trip.pickupLabel} đến ${trip.dropoffLabel}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onTouchStart={(e) => {
        if (e.target instanceof Element && e.target.closest('button')) return;
        if (e.touches.length === 1) {
          const rect = e.currentTarget.getBoundingClientRect();
          cachedRectRef.current = { left: rect.left, top: rect.top };
          const fromLeftEdge = e.touches[0].clientX - rect.left <= EDGE_SWIPE_GUARD_PX;
          isEdgeSwipingRef.current = fromLeftEdge;
          if (!fromLeftEdge) {
            e.stopPropagation();
          }
        } else {
          isEdgeSwipingRef.current = false;
          e.stopPropagation();
        }
      }}
      onTouchMove={(e) => {
        if (e.target instanceof Element && e.target.closest('button')) return;
        if (!isEdgeSwipingRef.current && e.touches.length >= 1) {
          e.stopPropagation();
        }
      }}
      onTouchEnd={(e) => {
        if (e.target instanceof Element && e.target.closest('button')) {
          isEdgeSwipingRef.current = false;
          return;
        }
        if (!isEdgeSwipingRef.current) {
          e.stopPropagation();
        }
        isEdgeSwipingRef.current = false;
      }}
      style={{ touchAction: 'none' }}
      className="relative h-full w-full overflow-hidden bg-[#ECEFE9] select-none cursor-grab active:cursor-grabbing"
    >
      {/* GPU-Composited Vector Cartography Layer */}
      <div
        ref={mapLayerRef}
        style={{
          width: MAP_WIDTH,
          height: MAP_HEIGHT,
          transformOrigin: '0 0',
          transform: `translate(${camera.panX.toFixed(2)}px, ${camera.panY.toFixed(2)}px) scale(${camera.zoom.toFixed(4)})`,
        }}
        className={`absolute left-0 top-0 pointer-events-none ${isGesturing ? 'will-change-transform' : ''}`}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          aria-hidden="true"
          className="block h-full w-full"
        >
          {/* Base Landmass */}
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#ECEFE9" />

          {/* Urban City Blocks */}
          <g fill="#F6F6F1" stroke="#E1E4DC" strokeWidth="1.2">
            {CAU_GIAY_CITY_BLOCKS.map((poly, idx) => (
              <polygon
                key={`blk-${idx}`}
                points={poly.map(([x, y]) => `${x},${y}`).join(' ')}
              />
            ))}
          </g>

          {/* Parks, University Campuses & Lakes */}
          {CAU_GIAY_POLYGONS.map((feature) => {
            const fill =
              feature.kind === 'park'
                ? '#CDE9D2'
                : feature.kind === 'water'
                  ? '#B5DCF6'
                  : '#E5E8DD';
            const stroke =
              feature.kind === 'park'
                ? '#B6DBBD'
                : feature.kind === 'water'
                  ? '#97C8EB'
                  : '#D4D8CB';
            return (
              <g key={feature.id}>
                <polygon
                  points={feature.points.map(([x, y]) => `${x},${y}`).join(' ')}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                {feature.labelPos && (
                  <text
                    x={feature.labelPos[0]}
                    y={feature.labelPos[1]}
                    textAnchor="middle"
                    fill="#3E6B48"
                    fontSize="12"
                    fontWeight="600"
                    style={{ paintOrder: 'stroke', stroke: '#ECF5EE', strokeWidth: 3 }}
                  >
                    {feature.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* To Lich River */}
          {CAU_GIAY_WATERWAYS.filter((w) => w.kind === 'river').map((river) => (
            <path
              key={river.id}
              d={tuplePointsToSvgPath(river.points)}
              fill="none"
              stroke="#B5DCF6"
              strokeWidth={river.width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Road Casing Pass (fused clean street outlines) */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {decorativeRoadSegments.map((seg) => (
              <path
                key={`${seg.id}-casing`}
                d={seg.d}
                stroke={ROAD_CASING_STYLE[seg.tier].color}
                strokeWidth={ROAD_CASING_STYLE[seg.tier].width}
              />
            ))}
            {roadSegments.map((seg) => (
              <path
                key={`${seg.id}-casing`}
                d={seg.d}
                stroke={ROAD_CASING_STYLE[seg.tier].color}
                strokeWidth={ROAD_CASING_STYLE[seg.tier].width}
              />
            ))}
          </g>

          {/* Bridges over To Lich River */}
          <g fill="none" strokeLinecap="butt">
            {CAU_GIAY_WATERWAYS.filter((w) => w.kind === 'bridge').map((bridge) => (
              <g key={bridge.id}>
                <path
                  d={tuplePointsToSvgPath(bridge.points)}
                  stroke="#B8C2CC"
                  strokeWidth={bridge.width + 3}
                />
                <path
                  d={tuplePointsToSvgPath(bridge.points)}
                  stroke="#FFFFFF"
                  strokeWidth={bridge.width}
                />
              </g>
            ))}
          </g>

          {/* Road Fill Pass */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {decorativeRoadSegments.map((seg) => (
              <path
                key={`${seg.id}-fill`}
                d={seg.d}
                stroke={ROAD_FILL_STYLE[seg.tier].color}
                strokeWidth={ROAD_FILL_STYLE[seg.tier].width}
              />
            ))}
            {roadSegments.map((seg) => (
              <path
                key={`${seg.id}-fill`}
                d={seg.d}
                stroke={ROAD_FILL_STYLE[seg.tier].color}
                strokeWidth={ROAD_FILL_STYLE[seg.tier].width}
              />
            ))}
          </g>

          {/* District Watermark Label */}
          <text
            x="458"
            y="494"
            textAnchor="middle"
            fill="#94A3B8"
            fillOpacity="0.45"
            fontSize="16"
            fontWeight="700"
            letterSpacing="3"
          >
            QUẬN CẦU GIẤY
          </text>

          {/* Street Name Labels */}
          <g>
            {CAU_GIAY_STREET_LABELS.map((label) => (
              <text
                key={label.id}
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${label.angle} ${label.x} ${label.y})`}
                fill={label.tier === 'highway' ? '#6B5B45' : '#52525B'}
                fontSize={label.tier === 'highway' ? '11.5' : '10.5'}
                fontWeight="600"
                style={{
                  paintOrder: 'stroke',
                  stroke: label.tier === 'highway' ? '#FAF3E3' : '#FFFFFF',
                  strokeWidth: 3.2,
                }}
              >
                {label.text}
              </text>
            ))}
          </g>

          {/* Subtle Secondary Landmark Dots */}
          <g>
            {secondaryLandmarks.map((node) => (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="4"
                  fill="#94A3B8"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x={node.x + 7}
                  y={node.y + 3}
                  fill="#64748B"
                  fontSize="9.5"
                  fontWeight="600"
                  style={{ paintOrder: 'stroke', stroke: '#F8FAFC', strokeWidth: 2.5 }}
                >
                  {node.landmark?.shortLabel}
                </text>
              </g>
            ))}
          </g>

          {/* Approach Leg (Light Blue, matching Ref Image) */}
          {trip.route.approachLeg && trip.route.approachLeg.points.length >= 2 && (
            <g>
              <path
                d={pointsToSvgPath(trip.route.approachLeg.points)}
                fill="none"
                stroke="#4F8CE6"
                strokeWidth="7.5"
                strokeOpacity="0.32"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={pointsToSvgPath(trip.route.approachLeg.points)}
                fill="none"
                stroke="#7BB3FA"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Primary Active / Cancelled Route Polyline */}
          {trip.route.primaryLeg.points.length >= 2 && (
            <g>
              <path
                d={pointsToSvgPath(trip.route.primaryLeg.points)}
                fill="none"
                stroke={trip.route.primaryLeg.kind === 'cancelled' ? '#475569' : '#1352A6'}
                strokeWidth={trip.route.primaryLeg.kind === 'cancelled' ? 6.5 : 9}
                strokeOpacity={trip.route.primaryLeg.kind === 'cancelled' ? 0.2 : 0.35}
                strokeDasharray={trip.route.primaryLeg.kind === 'cancelled' ? '10 8' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <motion.path
                key={`route-${trip.id}`}
                d={pointsToSvgPath(trip.route.primaryLeg.points)}
                fill="none"
                stroke={trip.route.primaryLeg.kind === 'cancelled' ? '#64748B' : '#1A73E8'}
                strokeWidth={trip.route.primaryLeg.kind === 'cancelled' ? 4.2 : 5.5}
                strokeDasharray={trip.route.primaryLeg.kind === 'cancelled' ? '10 8' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={prefersReducedMotion ? false : { pathLength: 0.15 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
            </g>
          )}
        </svg>
      </div>

      {/* Constant-Scale HTML Markers, Callouts & ETA Pills (Sharp typography at any zoom) */}
      <div
        ref={overlayLayerRef}
        style={{
          transform: `translate(${camera.panX.toFixed(2)}px, ${camera.panY.toFixed(2)}px)`,
        }}
        className={`pointer-events-none absolute left-0 top-0 z-10 ${isGesturing ? 'will-change-transform' : ''}`}
      >
        {/* Directional Navigation Disc (matching Ref Image) */}
        {navOrigin.showSeparateDisc && (
          <div
            data-world-x={navOrigin.x}
            data-world-y={navOrigin.y}
            style={{
              transform: `translate(${(navOrigin.x * camera.zoom).toFixed(2)}px, ${(navOrigin.y * camera.zoom).toFixed(2)}px)`,
            }}
            className="absolute left-0 top-0"
          >
            <div className="-translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white border-2 border-[#1A73E8]/30 shadow-lg">
              <IoNavigate
                aria-hidden="true"
                style={{ transform: `rotate(${navOrigin.angle.toFixed(1)}deg)` }}
                className="h-4 w-4 text-[#1A73E8]"
              />
            </div>
          </div>
        )}

        {/* Approach Leg White Pill (if multi-leg) */}
        {trip.route.approachLeg && (
          <div
            data-world-x={trip.route.approachLeg.pillAnchor.x}
            data-world-y={trip.route.approachLeg.pillAnchor.y}
            style={{
              transform: `translate(${(trip.route.approachLeg.pillAnchor.x * camera.zoom).toFixed(2)}px, ${(trip.route.approachLeg.pillAnchor.y * camera.zoom).toFixed(2)}px)`,
            }}
            className="absolute left-0 top-0"
          >
            <div className="-translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 shadow-md border border-slate-200/90 whitespace-nowrap">
              <span className="text-ios-caption-2 font-semibold text-[#111827] grap-tabular">
                {trip.route.approachLeg.durationText} · {trip.route.approachLeg.distanceText}
              </span>
            </div>
          </div>
        )}

        {/* Primary Route Blue Pill (matching Ref Image: "17 phút • 5.9 km") */}
        <div
          data-world-x={trip.route.primaryLeg.pillAnchor.x}
          data-world-y={trip.route.primaryLeg.pillAnchor.y}
          style={{
            transform: `translate(${(trip.route.primaryLeg.pillAnchor.x * camera.zoom).toFixed(2)}px, ${(trip.route.primaryLeg.pillAnchor.y * camera.zoom).toFixed(2)}px)`,
          }}
          className="pointer-events-auto absolute left-0 top-0"
        >
          <div className="-translate-x-1/2 -translate-y-1/2">
            <StoryEvidenceTarget
              item={tripEvidenceItem}
              disabled={isGesturing}
              onTriggerEvidence={onTriggerEvidence}
            >
              <div
                data-route-eta-pill="true"
                className={`rounded-full px-3 py-1 shadow-lg border whitespace-nowrap ${
                  trip.route.primaryLeg.kind === 'cancelled'
                    ? 'bg-[#475569] text-white border-white/25'
                    : 'bg-[#1A73E8] text-white border-white/30'
                }`}
              >
                <span className="text-ios-caption-2 font-bold grap-tabular">
                  {trip.route.primaryLeg.kind === 'cancelled'
                    ? `Đã hủy · ${trip.route.primaryLeg.distanceText}`
                    : `${trip.route.primaryLeg.durationText} · ${trip.route.primaryLeg.distanceText}`}
                </span>
              </div>
            </StoryEvidenceTarget>
          </div>
        </div>

        {/* Numbered Stop Markers & Callouts (1: Green Pickup, 2+: Red Dropoff / Amber Waypoint) */}
        {trip.route.stops.map((stop, idx) => {
          const pinBg =
            stop.kind === 'pickup'
              ? 'bg-[#00B14F]'
              : stop.kind === 'waypoint'
                ? 'bg-[#F59E0B]'
                : 'bg-[#EF4444]';
          return (
            <div
              key={`${stop.nodeId}-${stop.order}`}
              data-world-x={stop.x}
              data-world-y={stop.y}
              style={{
                transform: `translate(${(stop.x * camera.zoom).toFixed(2)}px, ${(stop.y * camera.zoom).toFixed(2)}px)`,
                zIndex: stop.kind === 'dropoff' ? 25 : 20,
              }}
              className="pointer-events-auto absolute left-0 top-0"
            >
              <div className="-translate-x-1/2 -translate-y-full flex flex-col items-center">
                <StoryEvidenceTarget
                  item={buildRouteStopEvidenceItem(trip, idx, caseId)}
                  disabled={isGesturing}
                  onTriggerEvidence={onTriggerEvidence}
                >
                  <div className="flex flex-col items-center">
                    {/* Floating White Place Callout Pill */}
                    <div className="mb-1 max-w-[178px] rounded-full bg-white px-2.5 py-1 shadow-md border border-slate-200/80">
                      <span className="block truncate text-ios-caption-1 font-semibold text-[#111827]">
                        {stop.label}
                      </span>
                    </div>

                    {/* Numbered Pin Badge */}
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${pinBg} text-white text-ios-caption-2 font-bold border-2 border-white shadow-md`}
                    >
                      {stop.order}
                    </div>
                  </div>
                </StoryEvidenceTarget>

                {/* Ground Anchor Dot */}
                <div
                  aria-hidden="true"
                  className="-mt-1 h-2.5 w-2.5 rounded-full bg-white border-2 border-[#111827] shadow-xs"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Map Chrome Controls (Top Overlay) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại lịch sử chuyến đi"
          className="pointer-events-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/95 text-[#111827] shadow-md border border-slate-200/80 hover:bg-white active:scale-95 transition-all"
        >
          <IoChevronBack aria-hidden="true" className="h-5 w-5" />
        </button>

        {/* Compact Horizontal Zoom & Recenter Controls */}
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-white/95 p-0.5 shadow-md border border-slate-200/80">
          <button
            type="button"
            onClick={() => zoomAroundCenter(1.25)}
            aria-label="Phóng to bản đồ"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 active:scale-95 transition-all"
          >
            <IoAdd aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomAroundCenter(0.8)}
            aria-label="Thu nhỏ bản đồ"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#111827] hover:bg-slate-100 active:scale-95 transition-all"
          >
            <IoRemove aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Căn giữa tuyến đường"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#007A37] hover:bg-[#E6F7EE] active:scale-95 transition-all"
          >
            <IoLocateOutline aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Bottom-Left District Context Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 shadow-xs border border-slate-200/80">
        <IoCompassOutline aria-hidden="true" className="h-3.5 w-3.5 text-[#007A37] shrink-0" />
        <span className="text-ios-caption-2 font-semibold text-[#111827] grap-tabular whitespace-nowrap">
          Quận Cầu Giấy, Hà Nội · {viewportSize.width > 0 ? `${Math.round(camera.zoom * 100)}%` : '100%'}
        </span>
      </div>
    </div>
  );
};
