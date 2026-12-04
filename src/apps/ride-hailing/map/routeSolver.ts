import type { RideServiceKind, RideStatus } from '../types';
import { CAU_GIAY_EDGES, CAU_GIAY_NODES, METERS_PER_UNIT } from './cauGiayGraph';
import { getCauGiayNodeById } from './placeCatalog';
import type { CauGiayEdge, CauGiayNode, RoutePoint, SolvedRouteLeg, SolvedTripRoute } from './types';

interface AdjacencyEntry {
  to: string;
  edge: CauGiayEdge;
  lengthUnits: number;
  polyline: RoutePoint[];
}

const NODE_MAP = new Map<string, CauGiayNode>(CAU_GIAY_NODES.map((n) => [n.id, n]));

function buildEdgePolyline(edge: CauGiayEdge, reverse = false): RoutePoint[] {
  const fromNode = NODE_MAP.get(edge.from);
  const toNode = NODE_MAP.get(edge.to);
  if (!fromNode || !toNode) return [];
  const rawPoints: RoutePoint[] = [
    { x: fromNode.x, y: fromNode.y },
    ...(edge.via ?? []).map(([x, y]) => ({ x, y })),
    { x: toNode.x, y: toNode.y },
  ];
  return reverse ? [...rawPoints].reverse() : rawPoints;
}

function polylineLengthUnits(points: ReadonlyArray<RoutePoint>): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

const ADJACENCY = (() => {
  const map = new Map<string, AdjacencyEntry[]>();
  for (const node of CAU_GIAY_NODES) {
    map.set(node.id, []);
  }
  for (const edge of CAU_GIAY_EDGES) {
    const forwardLine = buildEdgePolyline(edge, false);
    const reverseLine = buildEdgePolyline(edge, true);
    const len = polylineLengthUnits(forwardLine);
    map.get(edge.from)?.push({ to: edge.to, edge, lengthUnits: len, polyline: forwardLine });
    map.get(edge.to)?.push({ to: edge.from, edge, lengthUnits: len, polyline: reverseLine });
  }
  return map;
})();

function findEdgeBetween(fromId: string, toId: string): AdjacencyEntry | undefined {
  return ADJACENCY.get(fromId)?.find((entry) => entry.to === toId);
}

/**
 * Computes shortest street path between two Cau Giay nodes via Dijkstra.
 */
export function findShortestStreetPath(
  startId: string,
  endId: string,
): { nodeIds: string[]; points: RoutePoint[]; streetNames: string[]; lengthUnits: number } {
  if (startId === endId) {
    const node = NODE_MAP.get(startId);
    return {
      nodeIds: [startId],
      points: node ? [{ x: node.x, y: node.y }] : [],
      streetNames: [],
      lengthUnits: 0,
    };
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; entry: AdjacencyEntry }>();
  const unvisited = new Set<string>(CAU_GIAY_NODES.map((n) => n.id));

  for (const id of unvisited) dist.set(id, Number.POSITIVE_INFINITY);
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const candidate of unvisited) {
      const candidateDist = dist.get(candidate) ?? Number.POSITIVE_INFINITY;
      if (candidateDist < best) {
        best = candidateDist;
        current = candidate;
      }
    }
    if (!current || best === Number.POSITIVE_INFINITY || current === endId) break;
    unvisited.delete(current);

    for (const neighbor of ADJACENCY.get(current) ?? []) {
      if (!unvisited.has(neighbor.to)) continue;
      // Slightly favor major roads over small alleys for natural Grap routing.
      const tierWeight =
        neighbor.edge.tier === 'highway'
          ? 0.96
          : neighbor.edge.tier === 'primary'
            ? 1.0
            : neighbor.edge.tier === 'secondary'
              ? 1.04
              : 1.12;
      const alt = best + neighbor.lengthUnits * tierWeight;
      if (alt < (dist.get(neighbor.to) ?? Number.POSITIVE_INFINITY)) {
        dist.set(neighbor.to, alt);
        prev.set(neighbor.to, { nodeId: current, entry: neighbor });
      }
    }
  }

  const nodeIds: string[] = [];
  const segments: AdjacencyEntry[] = [];
  let cursor: string | undefined = endId;

  while (cursor && cursor !== startId) {
    const step = prev.get(cursor);
    if (!step) break;
    nodeIds.unshift(cursor);
    segments.unshift(step.entry);
    cursor = step.nodeId;
  }

  if (cursor !== startId) {
    const a = NODE_MAP.get(startId);
    const b = NODE_MAP.get(endId);
    const fallbackPoints = a && b ? [{ x: a.x, y: a.y }, { x: b.x, y: b.y }] : [];
    return {
      nodeIds: [startId, endId],
      points: fallbackPoints,
      streetNames: [],
      lengthUnits: polylineLengthUnits(fallbackPoints),
    };
  }

  nodeIds.unshift(startId);
  const points: RoutePoint[] = [];
  const streetNames: string[] = [];

  for (const seg of segments) {
    for (const pt of seg.polyline) {
      const last = points[points.length - 1];
      if (!last || last.x !== pt.x || last.y !== pt.y) {
        points.push(pt);
      }
    }
    if (streetNames[streetNames.length - 1] !== seg.edge.streetName) {
      streetNames.push(seg.edge.streetName);
    }
  }

  return {
    nodeIds,
    points,
    streetNames,
    lengthUnits: polylineLengthUnits(points),
  };
}

function buildExplicitPath(nodeIds: ReadonlyArray<string>): {
  nodeIds: string[];
  points: RoutePoint[];
  streetNames: string[];
  lengthUnits: number;
} {
  if (nodeIds.length === 0) {
    return { nodeIds: [], points: [], streetNames: [], lengthUnits: 0 };
  }
  const combinedNodes: string[] = [nodeIds[0]];
  const points: RoutePoint[] = [];
  const streetNames: string[] = [];

  const first = NODE_MAP.get(nodeIds[0]);
  if (first) points.push({ x: first.x, y: first.y });

  for (let i = 1; i < nodeIds.length; i += 1) {
    const fromId = nodeIds[i - 1];
    const toId = nodeIds[i];
    const direct = findEdgeBetween(fromId, toId);
    if (direct) {
      combinedNodes.push(toId);
      for (const pt of direct.polyline) {
        const last = points[points.length - 1];
        if (!last || last.x !== pt.x || last.y !== pt.y) points.push(pt);
      }
      if (streetNames[streetNames.length - 1] !== direct.edge.streetName) {
        streetNames.push(direct.edge.streetName);
      }
    } else {
      const sub = findShortestStreetPath(fromId, toId);
      for (const nid of sub.nodeIds.slice(1)) combinedNodes.push(nid);
      for (const pt of sub.points) {
        const last = points[points.length - 1];
        if (!last || last.x !== pt.x || last.y !== pt.y) points.push(pt);
      }
      for (const name of sub.streetNames) {
        if (streetNames[streetNames.length - 1] !== name) streetNames.push(name);
      }
    }
  }

  return {
    nodeIds: combinedNodes,
    points,
    streetNames,
    lengthUnits: polylineLengthUnits(points),
  };
}

function computePillAnchor(points: ReadonlyArray<RoutePoint>, offsetSide: 1 | -1 = 1): RoutePoint {
  if (points.length === 0) return { x: 450, y: 500 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y - 28 };

  const total = polylineLengthUnits(points);
  const target = total * 0.52;
  let walked = 0;

  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + segLen >= target && segLen > 0.001) {
      const ratio = (target - walked) / segLen;
      const midX = a.x + (b.x - a.x) * ratio;
      const midY = a.y + (b.y - a.y) * ratio;
      const nx = -(b.y - a.y) / segLen;
      const ny = (b.x - a.x) / segLen;
      return {
        x: midX + nx * 34 * offsetSide,
        y: midY + ny * 34 * offsetSide,
      };
    }
    walked += segLen;
  }

  const fallback = points[Math.floor(points.length / 2)];
  return { x: fallback.x, y: fallback.y - 22 };
}

function parseDistanceKmOverride(distance?: string): number | undefined {
  if (!distance) return undefined;
  const match = /(\d+(?:[.,]\d+)?)\s*km/i.exec(distance);
  if (!match) return undefined;
  const num = Number(match[1].replace(',', '.'));
  return Number.isFinite(num) && num > 0 ? num : undefined;
}

function parseDurationOverride(duration?: string): number | undefined {
  if (!duration) return undefined;
  const match = /(\d+)\s*phút/i.exec(duration);
  if (!match) return undefined;
  const mins = Number(match[1]);
  return Number.isFinite(mins) && mins > 0 ? mins : undefined;
}

function estimateDurationMinutes(distanceKm: number, serviceKind: RideServiceKind, legKind: 'approach' | 'primary' | 'cancelled'): number {
  if (legKind === 'cancelled') {
    return Math.max(2, Math.round(distanceKm * 3.5));
  }
  const avgKmh = serviceKind === 'express' ? 25 : serviceKind === 'car' ? 21 : 24;
  const baseOverhead = legKind === 'approach' ? 1 : 2;
  return Math.max(2, Math.round((distanceKm / avgKmh) * 60 + baseOverhead));
}

function formatKm(km: number): string {
  const rounded = Math.max(0.3, Math.round(km * 10) / 10);
  return `${rounded.toFixed(1)} km`;
}

function buildLeg(params: {
  id: string;
  kind: 'approach' | 'primary' | 'cancelled';
  stopIds: string[];
  explicitNodeIds?: ReadonlyArray<string>;
  fromLabel: string;
  toLabel: string;
  serviceKind: RideServiceKind;
  distanceOverride?: string;
  durationOverride?: string;
  offsetSide?: 1 | -1;
}): SolvedRouteLeg {
  const solved =
    params.explicitNodeIds && params.explicitNodeIds.length >= 2
      ? buildExplicitPath(params.explicitNodeIds)
      : buildExplicitPath(params.stopIds);

  const computedKm = Math.max(0.4, (solved.lengthUnits * METERS_PER_UNIT) / 1000);
  const distanceKm = parseDistanceKmOverride(params.distanceOverride) ?? Math.round(computedKm * 10) / 10;
  const durationMinutes =
    parseDurationOverride(params.durationOverride) ??
    estimateDurationMinutes(distanceKm, params.serviceKind, params.kind);

  return {
    id: params.id,
    kind: params.kind,
    fromLabel: params.fromLabel,
    toLabel: params.toLabel,
    nodeIds: solved.nodeIds,
    points: solved.points,
    distanceKm,
    durationMinutes,
    distanceText: formatKm(distanceKm),
    durationText: `${durationMinutes} phút`,
    pillAnchor: computePillAnchor(solved.points, params.offsetSide ?? 1),
    streetNames: solved.streetNames,
  };
}

export interface SolveTripRouteInput {
  pickupNodeId: string;
  pickupLabel: string;
  pickupAddress: string;
  dropoffNodeId: string;
  dropoffLabel: string;
  dropoffAddress: string;
  waypointNodeIds?: ReadonlyArray<string>;
  waypointLabels?: ReadonlyArray<string>;
  approachNodeId?: string;
  explicitRouteNodeIds?: ReadonlyArray<string>;
  serviceKind: RideServiceKind;
  status: RideStatus;
  distance?: string;
  durationText?: string;
}

export function solveTripRoute(input: SolveTripRouteInput): SolvedTripRoute {
  const pickupNode = getCauGiayNodeById(input.pickupNodeId) ?? CAU_GIAY_NODES[0];
  const dropoffNode = getCauGiayNodeById(input.dropoffNodeId) ?? CAU_GIAY_NODES[1];

  const validWaypoints = (input.waypointNodeIds ?? [])
    .map((id, idx) => {
      const node = getCauGiayNodeById(id);
      if (!node) return null;
      return {
        node,
        label: input.waypointLabels?.[idx] || node.landmark?.shortLabel || node.name,
      };
    })
    .filter((item): item is { node: CauGiayNode; label: string } => item !== null);

  const primaryStopIds = [
    pickupNode.id,
    ...validWaypoints.map((w) => w.node.id),
    dropoffNode.id,
  ];

  const primaryKind: 'primary' | 'cancelled' =
    input.status === 'cancelled' ? 'cancelled' : 'primary';

  const primaryLeg = buildLeg({
    id: 'leg-primary',
    kind: primaryKind,
    stopIds: primaryStopIds,
    explicitNodeIds: input.explicitRouteNodeIds,
    fromLabel: input.pickupLabel,
    toLabel: input.dropoffLabel,
    serviceKind: input.serviceKind,
    distanceOverride: input.distance,
    durationOverride: input.durationText,
    offsetSide: -1,
  });

  const approachNode = input.approachNodeId ? getCauGiayNodeById(input.approachNodeId) : undefined;
  const approachLeg =
    approachNode && approachNode.id !== pickupNode.id
      ? buildLeg({
          id: 'leg-approach',
          kind: 'approach',
          stopIds: [approachNode.id, pickupNode.id],
          fromLabel: approachNode.landmark?.shortLabel || approachNode.name,
          toLabel: input.pickupLabel,
          serviceKind: input.serviceKind,
          offsetSide: 1,
        })
      : undefined;

  const legs = approachLeg ? [approachLeg, primaryLeg] : [primaryLeg];

  const stops: SolvedTripRoute['stops'] = [
    {
      order: 1,
      nodeId: pickupNode.id,
      label: input.pickupLabel,
      address: input.pickupAddress,
      x: pickupNode.x,
      y: pickupNode.y,
      kind: 'pickup',
    },
    ...validWaypoints.map((wp, index) => ({
      order: index + 2,
      nodeId: wp.node.id,
      label: wp.label,
      address: wp.node.landmark?.address || wp.node.name,
      x: wp.node.x,
      y: wp.node.y,
      kind: 'waypoint' as const,
    })),
    {
      order: validWaypoints.length + 2,
      nodeId: dropoffNode.id,
      label: input.dropoffLabel,
      address: input.dropoffAddress,
      x: dropoffNode.x,
      y: dropoffNode.y,
      kind: 'dropoff',
    },
  ];

  const allPoints = legs.flatMap((leg) => leg.points);
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const pt of allPoints) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  if (!Number.isFinite(minX)) {
    minX = Math.min(pickupNode.x, dropoffNode.x);
    minY = Math.min(pickupNode.y, dropoffNode.y);
    maxX = Math.max(pickupNode.x, dropoffNode.x);
    maxY = Math.max(pickupNode.y, dropoffNode.y);
  }

  return {
    legs,
    primaryLeg,
    approachLeg,
    stops,
    bounds: { minX, minY, maxX, maxY },
    totalDistanceKm: primaryLeg.distanceKm,
    totalDurationMinutes: primaryLeg.durationMinutes,
    distanceText: primaryLeg.distanceText,
    durationText: primaryLeg.durationText,
    streetSummary: primaryLeg.streetNames.join(' -> '),
  };
}
