import type { CaseKnowledgeGraph, CaseGraphEdge, CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';

/** Wide 3:2 evidence board (world units). Sized for the 20-30 clue ceiling of a level. */
export const CANVAS_WIDTH = 1800;
export const CANVAS_HEIGHT = 1200;
export const MIN_ZOOM = 0.35;
export const MAX_ZOOM = 2.0;

/**
 * 3 columns centered horizontally on the 1800px canvas.
 * Card width = 176px. Gap = 28px. Total span = 584px.
 * Left & right margins = (1800 - 584) / 2 = 608px.
 * Column 0: 608 (center 696)
 * Column 1: 812 (center 900 - exact canvas center)
 * Column 2: 1016 (center 1104)
 */
export const CARD_WIDTH = 176;
export const PIN_OFFSET_X = CARD_WIDTH / 2;
export const PIN_OFFSET_Y = 3;
export const COLUMN_GAP = 28;
export const CORKBOARD_ROW_HEIGHT = 188;
export const CORKBOARD_VERTICAL_GAP = 32;
/** Vertically centers the first row of cards (~110px tall) at CANVAS_HEIGHT / 2. */
export const INITIAL_BASE_Y = Math.round(CANVAS_HEIGHT / 2 - 55);
/** Auto-placed rows hold up to 6 cards so the wide board fills sideways before downwards. */
export const MAX_ROW_COLUMNS = 6;

/**
 * Default fallback columns (centered at 900 with 28px gap).
 * Col 0: 608 (center 696)
 * Col 1: 812 (center 900 - canvas center)
 * Col 2: 1016 (center 1104)
 */
export const CORKBOARD_COLUMNS_X = [608, 812, 1016] as const;

/**
 * Calculates symmetric, centered X coordinates for `count` cards (1..3) in a row,
 * centered horizontally around `clusterCenterX`.
 */
export function getRowColumnPositions(count: number, clusterCenterX: number): number[] {
  const clampedCount = Math.max(1, Math.min(MAX_ROW_COLUMNS, count));
  const totalWidth = clampedCount * CARD_WIDTH + (clampedCount - 1) * COLUMN_GAP;
  let startX = clusterCenterX - totalWidth / 2;

  // Clamp within canvas boundaries [30, CANVAS_WIDTH - totalWidth - 30]
  startX = Math.max(30, Math.min(CANVAS_WIDTH - totalWidth - 30, startX));

  const positions: number[] = [];
  for (let i = 0; i < clampedCount; i++) {
    positions.push(Math.round(startX + i * (CARD_WIDTH + COLUMN_GAP)));
  }
  return positions;
}

const CHARS_PER_LINE = 18;
const LINE_HEIGHT = 18;

/** Visual lines that one evidence text needs at the card's 13px handwriting size. */
function estimateTextHeight(text: string): number {
  const lines = text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / CHARS_PER_LINE)), 0);
  // Long prose clamps to about 5 lines plus "Xem them"; decisive facts stay whole.
  return (lines > 6 ? 6 : lines) * LINE_HEIGHT + (lines > 6 ? 20 : 0);
}

/**
 * Computes an estimated card height to prevent row overlap.
 */
export function getEstimatedCardHeight(node: CaseGraphNode): number {
  const msgCount = node.messages?.length ?? 0;
  const isPureMediaCard = Boolean(node.imageSrc) && (!node.conversationId || msgCount === 0);
  if (isPureMediaCard) {
    const headerHeight = node.conversationId ? 34 : 0;
    const metaHeight = node.subtitle || node.eventDate || node.eventTime ? 52 : 8;
    const captionExtra = msgCount > 0 ? Math.min(msgCount, 2) * 40 : 0;
    // Polaroid media frame uses a compact 4:3 crop (~122px tall inside CARD_WIDTH = 176px).
    return 20 + headerHeight + 122 + metaHeight + captionExtra;
  }
  const texts = msgCount > 0 ? node.messages!.map(message => message.text) : node.subtitle ? [node.subtitle] : [];
  if (texts.length === 0) return 80;
  // Pin, title and padding, plus the printed type strip, a wrapped title, the (shipping) barcode and the (chat) sender line.
  const isChat = node.sourceAppId === 'internet-messaging' || node.sourceAppId === 'messages';
  const chrome = 52 + (node.sourceAppId ? 52 : 0) + (node.label.length > CHARS_PER_LINE ? 16 : 0) +
    (node.sourceAppId === 'ecommerce' ? 40 : 0) + (isChat ? 18 : 0);
  const body = texts.slice(0, 4).reduce((sum, text) => sum + 18 + estimateTextHeight(text), (Math.min(texts.length, 4) - 1) * 10);
  const mediaCount = node.messages?.filter(m => Boolean(m.imageSrc)).length || (node.imageSrc ? 1 : 0);
  const rideMap = node.sourceAppId === 'ride-hailing' ? 90 : 0;
  return Math.max(120, chrome + body + Math.min(mediaCount, 3) * 56 + rideMap);
}

/**
 * Places newly pinned nodes below all existing placed nodes in rows of up to 3 columns,
 * centered horizontally according to the current card areas (cluster center).
 * Guaranteed zero overlap with existing cards.
 */
export function placeNewNodesBelow(
  existingNodes: PlacedNode[],
  newNodes: CaseGraphNode[],
): PlacedNode[] {
  if (newNodes.length === 0) return [];

  // 1. Calculate the horizontal center of existing card areas
  let clusterCenterX = CANVAS_WIDTH / 2;
  if (existingNodes.length > 0) {
    const lefts = existingNodes.map(n => n.x);
    const rights = existingNodes.map(n => n.x + CARD_WIDTH);
    const clusterLeft = Math.min(...lefts);
    const clusterRight = Math.max(...rights);
    clusterCenterX = Math.round((clusterLeft + clusterRight) / 2);
  }

  const result: PlacedNode[] = [];
  const remainingNewNodes = [...newNodes];

  // 2. Check if the bottom-most row in existingNodes has capacity (< 3 cards)
  if (existingNodes.length > 0) {
    const maxY = Math.max(...existingNodes.map(n => n.y));
    const bottomRowCards = existingNodes.filter(n => Math.abs(n.y - maxY) <= 30);

    // Verify bottomRowCards is an open shelf row below other cards
    const otherCards = existingNodes.filter(n => Math.abs(n.y - maxY) > 30);
    const otherMaxBottom = otherCards.length > 0
      ? Math.max(...otherCards.map(n => n.y + getEstimatedCardHeight(n)))
      : 0;

    const currentXs = getRowColumnPositions(bottomRowCards.length, clusterCenterX);
    const isMatchingShelf = bottomRowCards.every(card =>
      currentXs.some(cx => Math.abs(card.x - cx) <= 25)
    );

    const isBottomShelf = isMatchingShelf && (otherCards.length === 0 || maxY >= otherMaxBottom - 20);

    if (isBottomShelf && bottomRowCards.length >= 1 && bottomRowCards.length < MAX_ROW_COLUMNS) {
      const slotsToFill = Math.min(MAX_ROW_COLUMNS - bottomRowCards.length, remainingNewNodes.length);
      const newTotalInRow = bottomRowCards.length + slotsToFill;
      const newXs = getRowColumnPositions(newTotalInRow, clusterCenterX);

      // Re-align existing cards on this row to stay centered
      bottomRowCards.forEach((card, idx) => {
        card.x = newXs[idx];
      });

      // Place incoming nodes into remaining slots on this row
      for (let i = 0; i < slotsToFill; i++) {
        const node = remainingNewNodes.shift()!;
        result.push({
          ...node,
          x: newXs[bottomRowCards.length + i],
          y: maxY,
        });
      }
    }
  }

  // 3. For any remaining new nodes, create new rows below the lowest existing card
  if (remainingNewNodes.length > 0) {
    const allExisting = [...existingNodes, ...result];
    const bottoms = allExisting.map(n => n.y + getEstimatedCardHeight(n));
    let baseY = Math.max(...bottoms, INITIAL_BASE_Y - CORKBOARD_VERTICAL_GAP) + CORKBOARD_VERTICAL_GAP;

    let idx = 0;
    while (idx < remainingNewNodes.length) {
      const nodesInThisRow = Math.min(MAX_ROW_COLUMNS, remainingNewNodes.length - idx);
      const xs = getRowColumnPositions(nodesInThisRow, clusterCenterX);
      const currentY = Math.max(40, Math.min(CANVAS_HEIGHT - 200, baseY));

      for (let c = 0; c < nodesInThisRow; c++) {
        const node = remainingNewNodes[idx + c];
        result.push({
          ...node,
          x: xs[c],
          y: currentY,
        });
      }

      const rowHeight = Math.max(...remainingNewNodes.slice(idx, idx + nodesInThisRow).map(getEstimatedCardHeight));
      idx += nodesInThisRow;
      baseY += Math.max(CORKBOARD_ROW_HEIGHT, rowHeight + CORKBOARD_VERTICAL_GAP);
    }
  }

  return result;
}

/**
 * Validates whether two nodes are already connected in the active notebook state.
 */
export function areNodesConnected(edges: CaseGraphEdge[], nodeAId: string, nodeBId: string): boolean {
  return edges.some(
    e => (e.sourceNodeId === nodeAId && e.targetNodeId === nodeBId) ||
         (e.sourceNodeId === nodeBId && e.targetNodeId === nodeAId),
  );
}

/**
 * Creates an edge between nodeA and nodeB.
 * Matches against the canonical CaseKnowledgeGraph to inherit properties like isSmokingGun and explanation.
 * If not in canonical graph, creates a player-speculative edge.
 */
export function createEdgeBetweenNodes(
  canonicalGraph: CaseKnowledgeGraph,
  existingEdges: CaseGraphEdge[],
  nodeAId: string,
  nodeBId: string,
  pinnedNodes?: CaseGraphNode[],
): { newEdge: CaseGraphEdge | null; isDuplicate: boolean } {
  if (nodeAId === nodeBId) return { newEdge: null, isDuplicate: false };
  if (areNodesConnected(existingEdges, nodeAId, nodeBId)) {
    return { newEdge: null, isDuplicate: true };
  }

  // A pinned card stands for every canonical node it can prove: its own id, its conversation,
  // and each pinned message (one thread card may carry several graph records, e.g. wife 18:55 + 20:46).
  const getEquivalentNodeIds = (targetId: string): string[] => {
    const ids = [targetId];
    const pinned = pinnedNodes?.find(n => n.nodeId === targetId);
    const canonicalNode = canonicalGraph.nodes.find(n => n.nodeId === targetId);
    const app = pinned?.sourceAppId ?? canonicalNode?.sourceAppId;
    const refs = new Set<string>(
      [
        pinned?.recordRefId,
        pinned?.conversationId,
        canonicalNode?.recordRefId,
        ...(canonicalNode?.alternateRecordRefIds ?? []),
        ...(pinned?.messages?.map(message => message.recordId) ?? []),
      ].filter((ref): ref is string => Boolean(ref)),
    );
    for (const other of canonicalGraph.nodes) {
      if (other.nodeId === targetId) continue;
      const otherRefs = [other.recordRefId, ...(other.alternateRecordRefIds ?? [])].filter(
        (ref): ref is string => Boolean(ref),
      );
      if (!otherRefs.some(ref => refs.has(ref))) continue;
      if (!other.sourceAppId || !app || other.sourceAppId === app) ids.push(other.nodeId);
    }
    return ids;
  };

  const nodeAIds = getEquivalentNodeIds(nodeAId);
  const nodeBIds = getEquivalentNodeIds(nodeBId);

  // Look for canonical match in both directions (including equivalent conversation nodes).
  // Prefer smoking-gun edges when a thread card carries multiple canonical message refs (e.g. thread_012).
  const canonicalMatches = canonicalGraph.edges.filter(
    e => (nodeAIds.includes(e.sourceNodeId) && nodeBIds.includes(e.targetNodeId)) ||
         (nodeBIds.includes(e.sourceNodeId) && nodeAIds.includes(e.targetNodeId)),
  );
  let canonical: CaseGraphEdge | undefined =
    canonicalMatches.find(e => e.isSmokingGun) ?? canonicalMatches[0];

  if (pinnedNodes) {
    const source = pinnedNodes.find(node => node.nodeId === nodeAId);
    const target = pinnedNodes.find(node => node.nodeId === nodeBId);
    const content = (node?: CaseGraphNode) =>
      [node?.subtitle, ...(node?.messages?.map(message => message.text) ?? [])].filter(Boolean).join('\n');
    // An order is tied to a phone only when the pinned phone record shows the order's own number.
    const orderCard = source?.sourceAppId === 'ecommerce' && target?.sourceAppId === 'phone' ? source
      : target?.sourceAppId === 'ecommerce' && source?.sourceAppId === 'phone' ? target : undefined;
    if (orderCard) {
      const phones = (node?: CaseGraphNode) => (content(node).match(/(?<!\d)(?:\+84|0)(?:[ .-]?\d){9}(?!\d)/g) ?? [])
        .map(phone => phone.replace(/[ .-]/g, '').replace(/^\+84/, '0'));
      const targetPhones = phones(target);
      if (phones(source).some(phone => targetPhones.includes(phone))) {
        // Any phone record (contact or call) with the order's number backs the order's canonical phone bridge.
        const orderIds = getEquivalentNodeIds(orderCard.nodeId);
        canonical = canonicalGraph.edges.find(edge => edge.relationship === 'bridges_identity' && (
          (orderIds.includes(edge.sourceNodeId) && canonicalGraph.nodes.find(n => n.nodeId === edge.targetNodeId)?.sourceAppId === 'phone') ||
          (orderIds.includes(edge.targetNodeId) && canonicalGraph.nodes.find(n => n.nodeId === edge.sourceNodeId)?.sourceAppId === 'phone')
        ));
      } else {
        canonical = undefined;
      }
    }
  }

  const edgeId = canonical?.edgeId ?? `custom_edge_${nodeAId}_${nodeBId}_${Date.now()}`;
  const relationship = canonical?.relationship ?? 'bridges_identity';
  const isSmokingGun = canonical?.isSmokingGun ?? false;
  const isCanonical = Boolean(canonical);
  const explanationRoastHint = canonical?.explanationRoastHint;

  return {
    newEdge: {
      edgeId,
      sourceNodeId: nodeAId,
      targetNodeId: nodeBId,
      relationship,
      isCanonical,
      isSmokingGun,
      explanationRoastHint,
    },
    isDuplicate: false,
  };
}

/**
 * Evaluates whether an alias is unmasked by checking if there is a path connecting
 * the alias node to the target suspect profile node.
 */
export function evaluateUnmaskedSuspects(
  canonicalGraph: CaseKnowledgeGraph,
  activeEdges: CaseGraphEdge[],
): string[] {
  const unmaskedIds: string[] = [];

  // Helper to test if an active edge matches a valid canonical edge
  const canonicalEdgeMap = new Set<string>();
  for (const edge of canonicalGraph.edges) {
    canonicalEdgeMap.add(`${edge.sourceNodeId}->${edge.targetNodeId}`);
    canonicalEdgeMap.add(`${edge.targetNodeId}->${edge.sourceNodeId}`);
  }

  // Build adjacency list for active edges, ONLY considering valid canonical relationships
  const adj = new Map<string, string[]>();
  for (const edge of activeEdges) {
    const isCanonical = edge.isCanonical ?? (
      canonicalEdgeMap.has(`${edge.sourceNodeId}->${edge.targetNodeId}`) ||
      canonicalGraph.edges.some(e => e.edgeId === edge.edgeId)
    );
    if (!isCanonical) continue;

    if (!adj.has(edge.sourceNodeId)) adj.set(edge.sourceNodeId, []);
    if (!adj.has(edge.targetNodeId)) adj.set(edge.targetNodeId, []);
    adj.get(edge.sourceNodeId)!.push(edge.targetNodeId);
    adj.get(edge.targetNodeId)!.push(edge.sourceNodeId);
  }

  const aliasNodes = canonicalGraph.nodes.filter(n => n.type === 'alias');
  const suspectNodes = canonicalGraph.nodes.filter(n => n.type === 'suspect');

  for (const alias of aliasNodes) {
    if (alias.unmasksToSuspectId) {
      // Direct explicit target mapping from case config
      if (hasPath(adj, alias.nodeId, alias.unmasksToSuspectId)) {
        unmaskedIds.push(alias.unmasksToSuspectId);
        unmaskedIds.push(alias.nodeId);
      }
    } else {
      // Fallback: check if connected to any canonical suspect node
      for (const suspect of suspectNodes) {
        if (hasPath(adj, alias.nodeId, suspect.nodeId)) {
          unmaskedIds.push(suspect.nodeId);
          unmaskedIds.push(alias.nodeId);
          break;
        }
      }
    }
  }

  for (const edge of activeEdges) {
    const canonicalEdge = canonicalGraph.edges.find(
      ce =>
        ce.edgeId === edge.edgeId ||
        (ce.sourceNodeId === edge.sourceNodeId && ce.targetNodeId === edge.targetNodeId) ||
        (ce.sourceNodeId === edge.targetNodeId && ce.targetNodeId === edge.sourceNodeId),
    );
    const isCanonical = edge.isCanonical ?? Boolean(canonicalEdge);
    if (!isCanonical) continue;
    const isSmokingGunBridge =
      (canonicalEdge?.relationship ?? edge.relationship) === 'bridges_identity' &&
      Boolean(canonicalEdge?.isSmokingGun ?? edge.isSmokingGun);
    if (!isSmokingGunBridge) continue;

    const endpointIds = [
      edge.sourceNodeId,
      edge.targetNodeId,
      ...(canonicalEdge ? [canonicalEdge.sourceNodeId, canonicalEdge.targetNodeId] : []),
    ];
    for (const endpointId of endpointIds) {
      const endpointNode = canonicalGraph.nodes.find(n => n.nodeId === endpointId);
      if (!endpointNode) continue;
      if (endpointNode.unmasksToSuspectId) {
        unmaskedIds.push(endpointNode.unmasksToSuspectId);
        unmaskedIds.push(endpointNode.nodeId);
      }
      const endpointRefs = new Set<string>(
        [endpointNode.recordRefId, ...(endpointNode.alternateRecordRefIds ?? [])].filter(
          (ref): ref is string => Boolean(ref),
        ),
      );
      for (const alias of aliasNodes) {
        if (!alias.unmasksToSuspectId) continue;
        if (endpointNode.sourceAppId && alias.sourceAppId && endpointNode.sourceAppId !== alias.sourceAppId) continue;
        const aliasRefs = [alias.recordRefId, ...(alias.alternateRecordRefIds ?? [])].filter(
          (ref): ref is string => Boolean(ref),
        );
        if (aliasRefs.some(ref => endpointRefs.has(ref))) {
          unmaskedIds.push(alias.unmasksToSuspectId);
          unmaskedIds.push(alias.nodeId);
        }
      }
    }
  }

  return Array.from(new Set(unmaskedIds));
}

function hasPath(adj: Map<string, string[]>, start: string, goal: string): boolean {
  if (start === goal) return true;
  const visited = new Set<string>();
  const queue = [start];
  visited.add(start);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === goal) return true;
    for (const neighbor of adj.get(current) ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return false;
}

/**
 * Evaluates active alibi contradictions in the graph.
 */
export function evaluateContradictions(activeEdges: CaseGraphEdge[]): string[] {
  return activeEdges
    .filter(e => e.relationship === 'contradicts_alibi')
    .map(e => e.edgeId);
}

/**
 * Calculates a catenary quadratic Bézier curve path and control point
 * simulating natural gravity sag of pinned detective yarn strings.
 */
export function calculateYarnStringCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  isContradiction: boolean,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  // Natural gravity sag: proportional to Euclidean distance
  // Contradiction strings (dashed yellow) are tauter with less sag
  const sag = isContradiction
    ? Math.min(16, Math.max(4, dist * 0.035))
    : Math.min(36, Math.max(8, dist * 0.075));

  const cx = mx;
  const cy = my + sag;
  const pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;

  return { cx, cy, pathD, dist, sag };
}

type Point = readonly [number, number];
/** A quadratic (3 points) or cubic (4 points) Bezier segment. */
type Segment = readonly Point[];

const ROUTE_SAMPLES = 16;

function segmentPoint(segment: Segment, t: number): Point {
  let points = segment;
  while (points.length > 1) {
    points = points.slice(1).map((p, i): Point => [
      points[i][0] + (p[0] - points[i][0]) * t,
      points[i][1] + (p[1] - points[i][1]) * t,
    ]);
  }
  return points[0];
}

/**
 * Routes a yarn string between two pins without crossing the body of either linked card.
 * - Side by side: leave each pin along the top edge and sag across the gap between the cards.
 * - One above the other: leave the upper pin sideways, hang along the outer edge, then
 *   enter the lower pin over its top edge.
 * - Cards dropped on top of each other: a plain sagging string.
 */
export function calculateYarnRoute(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  isKey: boolean,
  cardWidth = CARD_WIDTH,
) {
  const half = cardWidth / 2;
  const { cx, cy, sag } = calculateYarnStringCurve(x1, y1, x2, y2, isKey);
  const dx = x2 - x1;
  let segments: Segment[];
  if (Math.abs(dx) >= cardWidth + 12) {
    const s = Math.sign(dx);
    const a: Point = [x1 + s * (half + 6), y1 - 4];
    const b: Point = [x2 - s * (half + 6), y2 - 4];
    segments = [
      [[x1, y1], [x1 + s * half * 0.6, y1 - 11], a],
      [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 1.6], b],
      [b, [x2 - s * half * 0.6, y2 - 11], [x2, y2]],
    ];
  } else if (Math.abs(y2 - y1) >= 48) {
    const downward = y1 < y2;
    const [ux, uy, lx, ly] = downward ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
    const side = lx >= ux ? 1 : -1;
    const lane = side > 0 ? Math.max(ux, lx) + half + 10 : Math.min(ux, lx) - half - 10;
    const top: Point = [lane, uy + 18];
    const bottom: Point = [lane, ly - 18];
    const drop = bottom[1] - top[1];
    segments = [
      [[ux, uy], [lane, uy - 12], top],
      [top, [lane + side * 7, top[1] + drop * 0.4], [lane + side * 7, bottom[1] - drop * 0.25], bottom],
      [bottom, [lane, ly - 8], [lx, ly]],
    ];
    // The path always starts at the first pin, whichever card is on top.
    if (!downward) segments = segments.reverse().map(segment => [...segment].reverse());
  } else {
    segments = [[[x1, y1], [cx, cy], [x2, y2]]];
  }
  const pathD = segments.reduce(
    (d, [, ...rest]) => `${d} ${rest.length === 2 ? 'Q' : 'C'} ${rest.map(p => `${p[0]} ${p[1]}`).join(' ')}`,
    `M ${x1} ${y1}`,
  );
  const points = segments.flatMap(segment =>
    Array.from({ length: ROUTE_SAMPLES + 1 }, (_, i) => segmentPoint(segment, i / ROUTE_SAMPLES)));
  const mid = segmentPoint(segments[Math.floor(segments.length / 2)], 0.5);
  return { pathD, points, mid };
}

type CardDimension = { width?: number; height?: number };

/** Center the board, keeping high-degree cards central and yarn clear of other cards. */
export function autoArrangeNodes(
  nodes: PlacedNode[],
  edges: CaseGraphEdge[] = [],
  getCardDimension?: (nodeId: string) => CardDimension | undefined,
): PlacedNode[] {
  if (nodes.length === 0) return [];
  const sizes = nodes.map(node => {
    const measured = getCardDimension?.(node.nodeId);
    const width = measured?.width || CARD_WIDTH;
    const height = measured?.height || getEstimatedCardHeight(node);
    // Reserve room for the paper's maximum 1.6 degree tilt, plus the pin above it.
    const tilt = Math.sin(1.6 * Math.PI / 180);
    return { width, height, padX: height * tilt / 2, padY: Math.max(10, width * tilt / 2) };
  });
  const indices = new Map(nodes.map((node, i) => [node.nodeId, i]));
  const links = edges.flatMap(edge => {
    const source = indices.get(edge.sourceNodeId);
    const target = indices.get(edge.targetNodeId);
    return source === undefined || target === undefined || source === target
      ? [] : [{ source, target, contradiction: edge.relationship === 'contradicts_alibi' }];
  });
  const degrees = nodes.map(() => 0);
  for (const { source, target } of links) { degrees[source]++; degrees[target]++; }
  const order = nodes.map((_, i) => i).sort((a, b) => degrees[b] - degrees[a]);
  const positions = nodes.map(() => ({ x: 0, y: 0 }));

  const packed = new Set<number>();
  const score = () => {
    let crossings = 0;
    for (const { source, target, contradiction } of links) {
      if (!packed.has(source) || !packed.has(target)) continue;
      const a = positions[source];
      const b = positions[target];
      const y1 = a.y - sizes[source].height / 2 + PIN_OFFSET_Y;
      const y2 = b.y - sizes[target].height / 2 + PIN_OFFSET_Y;
      const { points } = calculateYarnRoute(a.x, y1, b.x, y2, contradiction, sizes[source].width);
      for (let i = 0; i < nodes.length; i++) {
        if (!packed.has(i) || i === source || i === target) continue;
        const { width, height, padX, padY } = sizes[i];
        const halfX = width / 2 + padX;
        const halfY = height / 2 + padY;
        if (points.some(([x, y]) => Math.abs(x - positions[i].x) <= halfX && Math.abs(y - positions[i].y) <= halfY)) {
          crossings++;
        }
      }
    }
    return crossings;
  };
  for (const i of order) {
    const neighbors = [...packed];
    const candidates = neighbors.length === 0 ? [{ x: 0, y: 0 }] : neighbors.flatMap(j => {
      const dx = (sizes[i].width + sizes[j].width) / 2 + sizes[i].padX + sizes[j].padX + 28;
      const dy = (sizes[i].height + sizes[j].height) / 2 + sizes[i].padY + sizes[j].padY + 28;
      return [-1, 0, 1].flatMap(x => [-1, 0, 1].filter(y => x !== 0 || y !== 0)
        .map(y => ({ x: positions[j].x + x * dx, y: positions[j].y + y * dy })));
    });
    packed.add(i);
    let bestPosition = candidates[0];
    let bestFootprint = Infinity;
    let bestCrossings = Infinity;
    let bestDistance = Infinity;
    for (const candidate of candidates) {
      if (neighbors.some(j =>
        Math.abs(candidate.x - positions[j].x) < (sizes[i].width + sizes[j].width) / 2 + sizes[i].padX + sizes[j].padX + 28 - 1e-6 &&
        Math.abs(candidate.y - positions[j].y) < (sizes[i].height + sizes[j].height) / 2 + sizes[i].padY + sizes[j].padY + 28 - 1e-6)) continue;
      positions[i] = candidate;
      // Prefer a small footprint around the hub, then choose the clearest strings within that footprint.
      const halfWidth = Math.max(...[...packed].map(j => Math.abs(positions[j].x) + sizes[j].width / 2 + sizes[j].padX));
      const halfHeight = Math.max(...[...packed].map(j => Math.abs(positions[j].y) + sizes[j].height / 2 + sizes[j].padY));
      const footprint = Math.max(halfWidth, halfHeight) ** 2 + halfWidth * halfHeight * 0.05;
      if (footprint > bestFootprint + 1e-6) continue;
      const crossings = score();
      const distance = Math.hypot(candidate.x, candidate.y);
      if (footprint < bestFootprint - 1e-6 || crossings < bestCrossings ||
          (crossings === bestCrossings && distance < bestDistance)) {
        bestPosition = candidate;
        bestFootprint = footprint;
        bestCrossings = crossings;
        bestDistance = distance;
      }
    }
    positions[i] = bestPosition;
  }
  const placed = nodes.map((node, i) => ({
    ...node, x: positions[i].x - sizes[i].width / 2, y: positions[i].y - sizes[i].height / 2,
  }));
  const center = calculateClueCardsCenter(placed, id => sizes[indices.get(id)!]);
  return placed.map(node => ({ ...node, x: node.x + CANVAS_WIDTH / 2 - center.x, y: node.y + CANVAS_HEIGHT / 2 - center.y }));
}

/** Keeps a card's top-left corner inside the board (drag and restored saves share this rule). */
export function clampCardPosition(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.round(Math.max(20, Math.min(CANVAS_WIDTH - 230, x))),
    y: Math.round(Math.max(20, Math.min(CANVAS_HEIGHT - 180, y))),
  };
}

/**
 * Clamps zoom scale within [MIN_ZOOM, MAX_ZOOM].
 */
export function clampZoom(scale: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
}

/**
 * Calculates the bounding box center of all placed clue cards.
 * If no cards are placed, defaults to the canvas center.
 */
export function calculateClueCardsCenter(
  nodes: PlacedNode[],
  getCardDimension?: (nodeId: string) => { width?: number; height?: number } | undefined,
): { x: number; y: number } {
  if (nodes.length === 0) {
    return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
  }
  const minX = Math.min(...nodes.map(n => n.x));
  const maxX = Math.max(
    ...nodes.map(n => n.x + (getCardDimension?.(n.nodeId)?.width ?? CARD_WIDTH)),
  );
  const minY = Math.min(...nodes.map(n => n.y));
  const maxY = Math.max(
    ...nodes.map(n => n.y + (getCardDimension?.(n.nodeId)?.height ?? getEstimatedCardHeight(n))),
  );
  return {
    x: Math.round((minX + maxX) / 2),
    y: Math.round((minY + maxY) / 2),
  };
}

