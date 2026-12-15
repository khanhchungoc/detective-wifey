import React, { useMemo } from 'react';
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
} from '../map/cauGiayGraph';
import type { RoadTier, RoutePoint, SolvedTripRoute } from '../map/types';

export interface CauGiayRouteMapPreviewProps {
  route: SolvedTripRoute;
  pickupLabel: string;
  dropoffLabel: string;
  variant?: 'compact' | 'relaxed';
  className?: string;
}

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

const TARGET_ASPECT = 16 / 10;
const MIN_VIEW_WIDTH = 260;
const MIN_VIEW_HEIGHT = MIN_VIEW_WIDTH / TARGET_ASPECT;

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

function computePreviewViewBox(bounds: SolvedTripRoute['bounds']): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const padX = 56;
  const padY = 48;
  let width = Math.max(MIN_VIEW_WIDTH, bounds.maxX - bounds.minX + padX * 2);
  let height = Math.max(MIN_VIEW_HEIGHT, bounds.maxY - bounds.minY + padY * 2);

  if (width / height < TARGET_ASPECT) {
    width = height * TARGET_ASPECT;
  } else {
    height = width / TARGET_ASPECT;
  }

  width = Math.min(width, MAP_WIDTH);
  height = Math.min(height, MAP_HEIGHT);

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  const x = clamp(centerX - width / 2, 0, Math.max(0, MAP_WIDTH - width));
  const y = clamp(centerY - height / 2, 0, Math.max(0, MAP_HEIGHT - height));

  return { x, y, width, height };
}

const PRECOMPUTED_ROADS = CAU_GIAY_EDGES.map((edge, idx) => {
  const fromNode = NODE_BY_ID.get(edge.from);
  const toNode = NODE_BY_ID.get(edge.to);
  if (!fromNode || !toNode) return null;
  const pts: Array<readonly [number, number]> = [
    [fromNode.x, fromNode.y],
    ...(edge.via ?? []),
    [toNode.x, toNode.y],
  ];
  return {
    id: `preview-road-${idx}`,
    tier: edge.tier,
    d: tuplePointsToSvgPath(pts),
  };
}).filter((item): item is { id: string; tier: RoadTier; d: string } => item !== null);

const PRECOMPUTED_DECORATIVE_ROADS = CAU_GIAY_DECORATIVE_LINES.map((road) => ({
  id: `preview-${road.id}`,
  tier: road.tier,
  d: tuplePointsToSvgPath(road.points),
}));

/**
 * Pure static SVG snapshot of a Grap (Cau Giay) A -> B route for corkboard cards and evidence modals.
 */
export const CauGiayRouteMapPreview: React.FC<CauGiayRouteMapPreviewProps> = ({
  route,
  pickupLabel,
  dropoffLabel,
  variant = 'compact',
  className = '',
}) => {
  const viewBox = useMemo(() => computePreviewViewBox(route.bounds), [route.bounds]);
  const pinScale = useMemo(() => clamp(viewBox.width / 320, 0.85, 2.2), [viewBox.width]);
  const isCancelled = route.primaryLeg.kind === 'cancelled';

  const pinRadius = (variant === 'relaxed' ? 10 : 12) * pinScale;
  const pinStroke = 2.4 * pinScale;
  const pinFontSize = (variant === 'relaxed' ? 10.5 : 12) * pinScale;
  const anchorRadius = 3.2 * pinScale;

  return (
    <div
      data-cau-giay-route-preview="true"
      aria-label={`Bản đồ lộ trình từ ${pickupLabel} đến ${dropoffLabel}`}
      className={`relative aspect-[16/10] w-full overflow-hidden bg-[#ECEFE9] select-none ${className}`}
    >
      <svg
        viewBox={`${viewBox.x.toFixed(1)} ${viewBox.y.toFixed(1)} ${viewBox.width.toFixed(1)} ${viewBox.height.toFixed(1)}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="block h-full w-full"
      >
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#ECEFE9" />

        <g fill="#F6F6F1" stroke="#E1E4DC" strokeWidth="1.2">
          {CAU_GIAY_CITY_BLOCKS.map((poly, idx) => (
            <polygon
              key={`blk-${idx}`}
              points={poly.map(([x, y]) => `${x},${y}`).join(' ')}
            />
          ))}
        </g>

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
            <polygon
              key={feature.id}
              points={feature.points.map(([x, y]) => `${x},${y}`).join(' ')}
              fill={fill}
              stroke={stroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          );
        })}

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

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {PRECOMPUTED_DECORATIVE_ROADS.map((seg) => (
            <path
              key={`${seg.id}-casing`}
              d={seg.d}
              stroke={ROAD_CASING_STYLE[seg.tier].color}
              strokeWidth={ROAD_CASING_STYLE[seg.tier].width}
            />
          ))}
          {PRECOMPUTED_ROADS.map((seg) => (
            <path
              key={`${seg.id}-casing`}
              d={seg.d}
              stroke={ROAD_CASING_STYLE[seg.tier].color}
              strokeWidth={ROAD_CASING_STYLE[seg.tier].width}
            />
          ))}
        </g>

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

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {PRECOMPUTED_DECORATIVE_ROADS.map((seg) => (
            <path
              key={`${seg.id}-fill`}
              d={seg.d}
              stroke={ROAD_FILL_STYLE[seg.tier].color}
              strokeWidth={ROAD_FILL_STYLE[seg.tier].width}
            />
          ))}
          {PRECOMPUTED_ROADS.map((seg) => (
            <path
              key={`${seg.id}-fill`}
              d={seg.d}
              stroke={ROAD_FILL_STYLE[seg.tier].color}
              strokeWidth={ROAD_FILL_STYLE[seg.tier].width}
            />
          ))}
        </g>

        {variant === 'relaxed' && (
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
                fontSize={label.tier === 'highway' ? '11' : '10'}
                fontWeight="600"
                style={{
                  paintOrder: 'stroke',
                  stroke: label.tier === 'highway' ? '#FAF3E3' : '#FFFFFF',
                  strokeWidth: 3,
                }}
              >
                {label.text}
              </text>
            ))}
          </g>
        )}

        {route.approachLeg && route.approachLeg.points.length >= 2 && (
          <g>
            <path
              d={pointsToSvgPath(route.approachLeg.points)}
              fill="none"
              stroke="#4F8CE6"
              strokeWidth={7.5 * pinScale}
              strokeOpacity="0.32"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pointsToSvgPath(route.approachLeg.points)}
              fill="none"
              stroke="#7BB3FA"
              strokeWidth={4.5 * pinScale}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {route.primaryLeg.points.length >= 2 && (
          <g>
            <path
              d={pointsToSvgPath(route.primaryLeg.points)}
              fill="none"
              stroke={isCancelled ? '#475569' : '#1352A6'}
              strokeWidth={(isCancelled ? 6 : 9) * pinScale}
              strokeOpacity={isCancelled ? 0.22 : 0.35}
              strokeDasharray={isCancelled ? `${10 * pinScale} ${8 * pinScale}` : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pointsToSvgPath(route.primaryLeg.points)}
              fill="none"
              stroke={isCancelled ? '#64748B' : '#1A73E8'}
              strokeWidth={(isCancelled ? 4 : 5.5) * pinScale}
              strokeDasharray={isCancelled ? `${10 * pinScale} ${8 * pinScale}` : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {route.stops.map((stop) => {
          const pinColor =
            stop.kind === 'pickup'
              ? '#00B14F'
              : stop.kind === 'waypoint'
                ? '#F59E0B'
                : '#EF4444';
          const pinCenterY = stop.y - pinRadius * 1.15;

          return (
            <g key={`${stop.nodeId}-${stop.order}`}>
              <circle
                cx={stop.x}
                cy={stop.y}
                r={anchorRadius}
                fill="#FFFFFF"
                stroke="#111827"
                strokeWidth={pinStroke * 0.7}
              />
              <circle
                cx={stop.x}
                cy={pinCenterY}
                r={pinRadius}
                fill={pinColor}
                stroke="#FFFFFF"
                strokeWidth={pinStroke}
              />
              <text
                x={stop.x}
                y={pinCenterY}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize={pinFontSize}
                fontWeight="700"
              >
                {stop.order}
              </text>
            </g>
          );
        })}
      </svg>

      {variant === 'relaxed' && (
        <div
          className={`pointer-events-none absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 font-sans text-[11px] font-semibold shadow-sm border whitespace-nowrap tabular-nums ${
            isCancelled
              ? 'bg-[#475569] text-white border-white/25'
              : 'bg-[#1A73E8] text-white border-white/30'
          }`}
        >
          {isCancelled ? `Đã hủy · ${route.distanceText}` : `${route.durationText} · ${route.distanceText}`}
        </div>
      )}
    </div>
  );
};
