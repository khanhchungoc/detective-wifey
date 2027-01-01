import { SAVE_VERSION } from '../../shared/data/saveVersion';
import { resolveConversationId } from '../../shared/contracts/conversationId';
import {
  placeNewNodesBelow,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  clampCardPosition,
} from './graphEngine';
import { getStringId } from './evidenceEngine';
import type { PlacedNode, CorkboardViewport, TaggedEvidenceItem } from './types';
import type { CaseKnowledgeGraph, BoardString, CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import { pickEvidenceMedia, type PinnedMessageEntry } from '../../shared/contracts/evidence';

/** 'wall' = whole board hung on the wall (no pan/zoom); 'focus' = zoomed into the board. */
export type CorkboardMode = 'wall' | 'focus';

export interface SavedCorkboardState {
  placedNodes: PlacedNode[];
  edges: BoardString[];
  viewport?: CorkboardViewport;
  mode?: CorkboardMode;
}

/** Screen gap (px) kept around the board in wall view so the detective office and lamp stay visible. */
const WALL_VIEW_MARGIN_PX = 36;
export const FOCUS_ZOOM = 1.0;
/** Lowest automatic zoom: the smallest card text (12px) still renders at 11px or more. */
export const READABLE_MIN_ZOOM = 0.92;
/** Screen space (px) covered by the status pill and pairing banner, the bottom dock, and the side gutters. */
export const FRAME_INSET = { top: 120, bottom: 110, side: 16 };

export interface CardBox {
  nodeId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Camera for entering focus view from a wall tap: all cards if they stay readable, else the tapped card
 * with its nearest neighbour. Returns null when neither fits.
 */
export function frameCardsForFocus(
  cards: readonly CardBox[],
  board: { width: number; height: number },
  tappedId?: string,
): CorkboardViewport | null {
  const frame = (group: readonly CardBox[]): CorkboardViewport | null => {
    const left = Math.min(...group.map(c => c.x));
    const right = Math.max(...group.map(c => c.x + c.width));
    const top = Math.min(...group.map(c => c.y));
    const bottom = Math.max(...group.map(c => c.y + c.height));
    const zoom = Math.min(
      FOCUS_ZOOM,
      (board.width - FRAME_INSET.side * 2) / (right - left),
      (board.height - FRAME_INSET.top - FRAME_INSET.bottom) / (bottom - top),
    );
    if (zoom < READABLE_MIN_ZOOM) return null;
    // The visible area sits off the screen centre when the top and bottom insets differ.
    const shift = (FRAME_INSET.top - FRAME_INSET.bottom) / 2;
    return { x: (left + right) / 2, y: (top + bottom) / 2 - shift / zoom, zoom };
  };

  if (cards.length === 0) return null;
  const all = frame(cards);
  if (all) return all;
  const tapped = cards.find(c => c.nodeId === tappedId);
  if (!tapped) return null;
  const distance = (c: CardBox) => Math.hypot(
    c.x + c.width / 2 - tapped.x - tapped.width / 2,
    c.y + c.height / 2 - tapped.y - tapped.height / 2,
  );
  const [nearest] = cards.filter(c => c !== tapped).sort((a, b) => distance(a) - distance(b));
  return nearest ? frame([tapped, nearest]) : null;
}

export function isInsideBoard(point: { x: number; y: number }): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= CANVAS_WIDTH && point.y <= CANVAS_HEIGHT;
}

/** Floating controls over the board (not the buttons printed on cards) stay usable in wall view. */
export function isBoardChromeControl(target: EventTarget): boolean {
  const el = target as HTMLElement;
  return Boolean(el.closest('button, .corkboard-control-dock, .corkboard-drawer')) && !el.closest('[data-node-id]');
}

export function computeWallViewport(board: HTMLElement | null): CorkboardViewport {
  // Before the board mounts, the full-screen notebook matches the window size.
  const width = board?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || 390;
  const height = board?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 0) || 844;
  const isLandscape = width >= height;
  const marginX = isLandscape ? Math.max(WALL_VIEW_MARGIN_PX, Math.round(width * 0.18)) : WALL_VIEW_MARGIN_PX;
  const marginY = isLandscape ? Math.max(WALL_VIEW_MARGIN_PX, Math.round(height * 0.26)) : WALL_VIEW_MARGIN_PX;
  const fit = Math.min(
    (width - marginX * 2) / CANVAS_WIDTH,
    (height - marginY * 2) / CANVAS_HEIGHT,
  );
  const zoom = Math.max(0.05, fit);
  // Position the board slightly above center on the wall, sitting cleanly beneath the top lamp.
  const upwardShiftPx = Math.round(height * (isLandscape ? 0.02 : 0.04));
  return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 + upwardShiftPx / zoom, zoom };
}

function getStorageKey(caseId?: string): string {
  return `detective:v${SAVE_VERSION}:${caseId || 'case_01'}:corkboard_state`;
}

export function loadSavedCorkboard(caseId?: string): SavedCorkboardState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = localStorage.getItem(getStorageKey(caseId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.placedNodes) && Array.isArray(parsed.edges)) {
        return parsed as SavedCorkboardState;
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  return null;
}

export function persistCorkboard(
  caseId: string | undefined,
  placedNodes: PlacedNode[],
  edges: BoardString[],
  viewport?: CorkboardViewport,
  mode?: CorkboardMode,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    let resolvedViewport = viewport;
    let resolvedMode = mode;
    if (!resolvedViewport || !resolvedMode) {
      const existing = loadSavedCorkboard(caseId);
      resolvedViewport ??= existing?.viewport;
      resolvedMode ??= existing?.mode;
    }
    localStorage.setItem(
      getStorageKey(caseId),
      JSON.stringify({ placedNodes, edges, viewport: resolvedViewport, mode: resolvedMode }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function pruneEdgesToNodes(
  edges: readonly BoardString[],
  nodes: ReadonlyArray<{ nodeId: string }>,
): BoardString[] {
  const nodeIds = new Set(nodes.map(node => node.nodeId));
  return edges.filter(edge => nodeIds.has(edge.sourceNodeId) && nodeIds.has(edge.targetNodeId));
}

function cleanLabel(name?: string): string {
  if (!name) return '';
  return name.replace(/^Tin nhắn:\s*/i, '').trim();
}

function buildInitialPlacedNodes(
  savedState: SavedCorkboardState | null,
  allTaggedNodes: CaseGraphNode[],
): PlacedNode[] {
  const seenIds = new Set<string>();
  const restoredPlaced: PlacedNode[] = [];

  if (savedState && savedState.placedNodes.length > 0) {
    for (const saved of savedState.placedNodes) {
      // Find matching node from allTaggedNodes
      let targetNode = allTaggedNodes.find(n => n.nodeId === saved.nodeId);
      // If saved was legacy node for a conversation (e.g. node_internet-messaging_thread_004_m4 or node_record_zola_chat)
      if (!targetNode && (saved.nodeId.includes('thread_') || saved.nodeId.includes('chat:'))) {
        targetNode = allTaggedNodes.find(n =>
          (n.recordRefId && saved.nodeId.includes(n.recordRefId)) ||
          (n.conversationId && saved.nodeId.includes(n.conversationId)) ||
          (cleanLabel(saved.label) === n.label),
        );
      }

      if (targetNode && !seenIds.has(targetNode.nodeId)) {
        seenIds.add(targetNode.nodeId);
        // Older saves came from a taller board; pull any off-board card back inside.
        restoredPlaced.push({
          ...targetNode,
          ...clampCardPosition(saved.x, saved.y),
        });
      }
    }
  }

  // Auto-place any newly tagged clues that aren't in the saved placed nodes yet
  const unplaced = allTaggedNodes.filter(n => !seenIds.has(n.nodeId));
  if (unplaced.length === 0) {
    return restoredPlaced;
  }

  const newlyPlaced = placeNewNodesBelow(restoredPlaced, unplaced);
  return [...restoredPlaced, ...newlyPlaced];
}

export function restoreCorkboardState(
  savedState: SavedCorkboardState | null,
  allTaggedNodes: CaseGraphNode[],
): { placedNodes: PlacedNode[]; edges: BoardString[] } {
  const placedNodes = buildInitialPlacedNodes(savedState, allTaggedNodes);
  // Saved strings keep only their two ends: what they prove is regraded from the graph.
  const strings = new Map(pruneEdgesToNodes(savedState?.edges || [], placedNodes).map(
    ({ sourceNodeId, targetNodeId, relationship }) => {
      const edgeId = getStringId(sourceNodeId, targetNodeId);
      return [edgeId, { edgeId, sourceNodeId, targetNodeId, relationship }];
    }));
  const edges = [...strings.values()];
  return { placedNodes, edges };
}

/**
 * Maps player tagged clues/suspects from PlaySession to CaseGraphNode items.
 * Matches canonical graph nodes where possible, or generates dynamic nodes.
 * Invariant: All messages from the same conversation/contact map to exactly ONE node.
 */
export function deriveNodesFromTaggedEvidence(
  canonicalGraph: CaseKnowledgeGraph,
  taggedSuspects?: TaggedEvidenceItem[],
): CaseGraphNode[] {
  if (!taggedSuspects || taggedSuspects.length === 0) {
    return [];
  }

  const nodes: CaseGraphNode[] = [];
  const addedNodeIds = new Set<string>();

  for (const tag of taggedSuspects) {
    const rawConvId = tag.conversationId || tag.evidence?.conversationId || (tag.evidence?.kind === 'conversation' ? tag.evidence.recordId : undefined);
    // Resolve conversationId from recordId if format is thread_003_m4 or chat:shop:message:1
    let conversationId = rawConvId ?? resolveConversationId(tag.sourceApp, tag.evidence?.recordId);
    const cleanedDisplayName = cleanLabel(tag.displayName);
    // Legacy contact tags carry no record id: resolve the thread from the visible contact name.
    conversationId ??= resolveConversationId(tag.sourceApp, undefined, undefined, cleanedDisplayName);

    const label = (tag.conversationId || tag.isExplicitConversationPin || conversationId)
      ? (cleanedDisplayName || tag.evidence?.visibleAlias || tag.evidence?.title || 'Cuộc trò chuyện')
      : (cleanLabel(tag.evidence?.title) || cleanedDisplayName || 'Manh mối');

    // Extract incoming messages
    const incomingMessages: PinnedMessageEntry[] = [...(tag.messages || [])];
    if (incomingMessages.length === 0 && tag.evidence?.snippet && tag.evidence.snippet.trim()) {
      const isMessageRecord = tag.evidence.kind === 'message' ||
        (tag.evidence.recordId && tag.evidence.recordId !== conversationId) ||
        tag.displayName.startsWith('Tin nhắn:');
      if (isMessageRecord) {
        let eventTime = tag.evidence.eventTime;
        const eventDate = tag.evidence.eventDate;
        if (!eventTime && tag.evidence.subtitle) {
          const timeMatch = tag.evidence.subtitle.match(/(?:Thời gian:\s*|•\s*)(\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}|\d{1,2}:\d{2})/i);
          if (timeMatch) {
            eventTime = timeMatch[1];
          }
        }
        incomingMessages.push({
          recordId: tag.evidence.recordId || `msg_${tag.timestamp}`,
          text: tag.evidence.snippet,
          eventTime,
          eventDate,
          rawTimestamp: tag.evidence.rawTimestamp,
          clueRefId: tag.evidence.clueRefId,
          direction: tag.evidence.direction,
          sender: tag.evidence.sender,
          senderName: tag.evidence.senderName,
          ...pickEvidenceMedia(tag.evidence),
        });
      }
    }

    for (const m of incomingMessages) {
      if (!m.eventTime && tag.evidence?.subtitle) {
        const timeMatch = tag.evidence.subtitle.match(/(?:Thời gian:\s*|•\s*)(\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}|\d{1,2}:\d{2})/i);
        if (timeMatch) {
          m.eventTime = timeMatch[1];
        }
      }
    }

    // 1. Match the canonical graph node: the conversation itself, then any pinned message, then the
    // record id. Distinct records (e.g. tx_003 vs tx_005) sharing a clueRefId must NOT collapse into one card.
    const inApp = (n: CaseGraphNode) => n.sourceAppId === tag.sourceApp;
    const matchesRef = (n: CaseGraphNode, ref: string) =>
      n.recordRefId === ref || Boolean(n.alternateRecordRefIds?.includes(ref));
    let canonicalMatch = conversationId
      ? canonicalGraph.nodes.find(n => inApp(n) && matchesRef(n, conversationId))
      : undefined;
    for (const m of incomingMessages) {
      if (canonicalMatch) break;
      canonicalMatch = canonicalGraph.nodes.find(n => inApp(n) && matchesRef(n, m.recordId));
    }
    if (!canonicalMatch && tag.evidence?.recordId) {
      canonicalMatch = canonicalGraph.nodes.find(n => inApp(n) && matchesRef(n, tag.evidence!.recordId));
    }

    // A tag with its own record id is a distinct record even when it shares a clueRefId with a canonical node.
    if (!canonicalMatch && !conversationId && !tag.evidence?.recordId && tag.evidence?.clueRefId) {
      canonicalMatch = canonicalGraph.nodes.find(n =>
        Boolean(n.clueRefId === tag.evidence!.clueRefId && (!n.sourceAppId || n.sourceAppId === tag.sourceApp)),
      );
    }

    // 2. If no record/clue match, match by label for person tags or conversation pins
    // Invariant: Different apps maintain separate cards and never conflate into each other
    if (!canonicalMatch && (!tag.evidence || conversationId || tag.isExplicitConversationPin)) {
      canonicalMatch = canonicalGraph.nodes.find(n => {
        const matchesLabel = n.label === cleanedDisplayName || n.nodeId === tag.suspectId;
        if (!matchesLabel) return false;
        // If the node has a sourceAppId, it must match the tag's sourceApp
        if (n.sourceAppId && tag.sourceApp && n.sourceAppId !== tag.sourceApp) return false;
        return true;
      });
    }

    const targetNodeId = canonicalMatch
      ? canonicalMatch.nodeId
      : `node_${tag.sourceApp}_${conversationId || tag.evidence?.recordId || tag.suspectId}`;

    if (addedNodeIds.has(targetNodeId)) {
      // Merge messages into the existing node
      const existing = nodes.find(n => n.nodeId === targetNodeId);
      if (existing) {
        const curMsgs = [...(existing.messages || [])];
        for (const m of incomingMessages) {
          if (!curMsgs.some(em => (em.recordId && em.recordId === m.recordId) || (em.text && em.text.trim() === m.text.trim()))) {
            curMsgs.push(m);
          }
        }
        existing.messages = curMsgs;
        if (curMsgs.length > 0) existing.subtitle = undefined;
        existing.isExplicitConversationPin = existing.isExplicitConversationPin || tag.isExplicitConversationPin;
        Object.assign(existing, {
          ...pickEvidenceMedia(existing),
          ...pickEvidenceMedia(tag.evidence),
        });
      }
    } else {
      const hasMessages = incomingMessages.length > 0;
      const isPhotoEvidence = tag.evidence?.kind === 'photo' || Boolean(tag.evidence?.imageSrc);
      const subtitle = hasMessages
        ? undefined
        : isPhotoEvidence
          ? (tag.evidence?.subtitle || (tag.evidence?.snippet?.trim() ? tag.evidence.snippet : canonicalMatch?.subtitle))
          : (tag.isExplicitConversationPin ? undefined : (tag.evidence?.snippet ?? canonicalMatch?.subtitle));

      if (canonicalMatch) {
        nodes.push({
          ...canonicalMatch,
          label,
          subtitle,
          sourceAppId: tag.sourceApp,
          recordRefId: tag.evidence?.recordId || conversationId || canonicalMatch.recordRefId,
          clueRefId: tag.evidence?.clueRefId || canonicalMatch.clueRefId,
          conversationId,
          visibleAlias: tag.visibleAlias || tag.evidence?.visibleAlias || cleanedDisplayName,
          isExplicitConversationPin: tag.isExplicitConversationPin,
          messages: incomingMessages,
          suspectId: tag.suspectId,
          subjectSuspectId: tag.evidence?.suspectId,
          eventTime: tag.evidence?.eventTime,
          eventDate: tag.evidence?.eventDate,
          rawTimestamp: tag.evidence?.rawTimestamp,
          direction: tag.evidence?.direction,
          sender: tag.evidence?.sender,
          ...pickEvidenceMedia(canonicalMatch),
          ...pickEvidenceMedia(tag.evidence),
        });
      } else {
        nodes.push({
          nodeId: targetNodeId,
          type: tag.evidence ? 'record_clue' : 'suspect',
          label,
          subtitle,
          sourceAppId: tag.sourceApp,
          recordRefId: tag.evidence?.recordId || conversationId,
          clueRefId: tag.evidence?.clueRefId,
          conversationId,
          visibleAlias: tag.visibleAlias || tag.evidence?.visibleAlias || cleanedDisplayName,
          isExplicitConversationPin: tag.isExplicitConversationPin,
          messages: incomingMessages,
          suspectId: tag.suspectId,
          subjectSuspectId: tag.evidence?.suspectId,
          eventTime: tag.evidence?.eventTime,
          eventDate: tag.evidence?.eventDate,
          rawTimestamp: tag.evidence?.rawTimestamp,
          direction: tag.evidence?.direction,
          sender: tag.evidence?.sender,
          ...pickEvidenceMedia(tag.evidence),
          isInitialDisguise: false,
        });
      }
      addedNodeIds.add(targetNodeId);
    }
  }

  return nodes;
}
