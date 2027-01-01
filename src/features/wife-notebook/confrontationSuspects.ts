import type { CaseConfig } from '../../shared/contracts/case-schema';
import type { CaseKnowledgeGraph, BoardString, CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import type { TaggedEvidenceItem, PlacedNode } from './types';
import { evaluateBoard, getCardNodeIds, getUnmaskedByEvidence } from './evidenceEngine';

export const DEFAULT_CULPRIT_SUSPECT_ID = 'suspect_01';

export interface SuspectOnBoard {
  id: string;
  displayName: string;
  alias?: string;
  roleOrSubtitle?: string;
  avatarName?: string;
  sourceApp?: string;
  isCulprit?: boolean;
  isUnmasked?: boolean;
  unmaskedEvidenceHint?: string;
}

/** A group chat card is titled by the group. For suspect matching it stands for its first other sender. */
export function asPersonCard<T extends CaseGraphNode>(node: T): T {
  const name = node.messages?.find(message => message.senderName && message.direction !== 'outgoing')?.senderName;
  return name ? { ...node, label: name, visibleAlias: name } : node;
}

/**
 * Derives distinct suspects that have been added to the corkboard or tagged evidence.
 */
export function getSuspectsOnBoard({
  placedNodes: boardNodes = [],
  taggedSuspects = [],
  caseConfig,
  knowledgeGraph,
  edges = [],
  unmaskedSuspectIds = [],
}: {
  placedNodes?: PlacedNode[];
  taggedSuspects?: TaggedEvidenceItem[];
  caseConfig?: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  edges?: BoardString[];
  unmaskedSuspectIds?: string[];
}): SuspectOnBoard[] {
  const culpritId = caseConfig?.groundTruth?.culpritSuspectId ?? DEFAULT_CULPRIT_SUSPECT_ID;
  const suspectsMap = new Map<string, SuspectOnBoard>();
  const placedNodes = boardNodes.map(asPersonCard);

  // Helper to determine if a node represents "Vợ" (the player) - must never be an accusation suspect
  const isWifeNode = (label?: string, id?: string) => {
    if (!label && !id) return false;
    const clean = (label || '').trim().toLowerCase();
    const cleanId = (id || '').trim().toLowerCase();
    return clean === 'vợ' || clean === 'vo' || clean === 'vợ yêu' || cleanId.includes('wife');
  };

  const board = evaluateBoard(knowledgeGraph, edges, placedNodes);
  const unmaskedByEvidence = knowledgeGraph ? getUnmaskedByEvidence(knowledgeGraph, board) : new Set<string>();
  // The hint names the phone number only when a true string actually touches it.
  const phoneNode = knowledgeGraph?.nodes.find(n => n.type === 'bridge_id' && /^SĐT/i.test(n.label));
  const hasPhoneBridge = Boolean(knowledgeGraph && phoneNode && edges.some(edge =>
    board.links.get(edge.edgeId)?.some(link => [
      link.sourceNodeId,
      link.targetNodeId,
      ...getCardNodeIds(knowledgeGraph, edge.sourceNodeId, placedNodes),
      ...getCardNodeIds(knowledgeGraph, edge.targetNodeId, placedNodes),
    ].includes(phoneNode.nodeId))));

  // Pin order lives on the play-session tag: moving a card keeps it, removing and pinning again renews it.
  const pinnedAt = (node: PlacedNode) =>
    taggedSuspects.find(tag => tag.suspectId === node.suspectId)?.timestamp ?? 0;
  const kgNodeOf = (node: PlacedNode) => knowledgeGraph?.nodes.find(kn => kn.nodeId === node.nodeId);
  // Cards that show a person. Evidence cards (orders, photos, phone bridge, alibi) never name a suspect.
  const isPersonCard = (node: PlacedNode) => {
    const kind = kgNodeOf(node)?.type;
    if (kind === 'record_clue' || kind === 'bridge_id' || kind === 'timeline_slot') return false;
    return Boolean(node.type === 'suspect' || node.type === 'alias' || node.conversationId ||
      (node.visibleAlias && ['phone', 'messages', 'internet-messaging'].includes(node.sourceAppId || '')));
  };
  const stripMeta = (raw: string) => raw.split('·')[0].split('(')[0].trim();
  const claimedCards = new Set<string>();

  // 1. From caseConfig suspectPool
  const suspectPool = caseConfig?.suspectPool ?? [];
  for (const poolItem of suspectPool) {
    if (isWifeNode(poolItem.displayName, poolItem.suspectId)) continue;
    const isCulprit = poolItem.suspectId === culpritId;
    const pointsHere = (id?: string) => Boolean(id?.includes(poolItem.suspectId));

    const realNode = knowledgeGraph?.nodes.find(
      kn => kn.type === 'suspect' && (kn.nodeId === poolItem.suspectId || kn.nodeId.endsWith(`_${poolItem.suspectId}`)),
    );
    const aliasNode = knowledgeGraph?.nodes.find(kn => kn.type === 'alias' && pointsHere(kn.unmasksToSuspectId));
    const poolName = stripMeta(poolItem.displayName);
    const realName = realNode ? stripMeta(realNode.label) : poolName;
    const coverName = aliasNode && stripMeta(aliasNode.label) !== realName ? aliasNode.label : undefined;
    const names = [poolItem.displayName, poolName, realName, aliasNode?.label];

    const cards = placedNodes.filter(node => !isWifeNode(node.label, node.nodeId) && (
      node.subjectSuspectId === poolItem.suspectId ||
      node.suspectId === poolItem.suspectId ||
      node.nodeId.includes(poolItem.suspectId) ||
      names.includes(node.label) ||
      pointsHere(kgNodeOf(node)?.unmasksToSuspectId)
    ));
    const tagged = taggedSuspects.find(tag => tag.suspectId === poolItem.suspectId);

    if (cards.length > 0 || tagged) {
      cards.forEach(card => claimedCards.add(card.nodeId));
      // The suspect looks like the person card pinned last; ties go to the later card on the board.
      const face = cards.filter(isPersonCard).reduce<PlacedNode | undefined>(
        (latest, card) => (latest && pinnedAt(latest) > pinnedAt(card) ? latest : card), undefined);
      // No person card: a disguised suspect keeps the cover name (a case may file them under the real one),
      // anyone else takes the label of their own pinned evidence.
      const fallbackName = coverName
        ? (poolName === realName ? coverName : poolItem.displayName)
        : tagged?.displayName ?? cards[0]?.label ?? poolItem.displayName;
      const displayName = face?.label ?? fallbackName;
      const avatarName = face?.visibleAlias || displayName;
      const alias = coverName ?? cards.find(card => card.visibleAlias)?.visibleAlias ?? tagged?.visibleAlias;

      // Check whether this suspect has been unmasked
      const isUnmasked = unmaskedByEvidence.has(poolItem.suspectId) || unmaskedSuspectIds.some(pointsHere);

      let unmaskedEvidenceHint: string | undefined;
      if (isUnmasked) {
        if (hasPhoneBridge && phoneNode) {
          unmaskedEvidenceHint = `Trùng ${phoneNode.label}`;
        } else {
          unmaskedEvidenceHint = 'Khớp dữ liệu nhận diện';
        }
      }

      suspectsMap.set(poolItem.suspectId, {
        id: poolItem.suspectId,
        displayName,
        alias,
        sourceApp: (face ?? cards[0])?.sourceAppId || tagged?.sourceApp || poolItem.initialDiscoveredApp,
        avatarName,
        isCulprit,
        isUnmasked,
        unmaskedEvidenceHint,
      });
    }
  }

  // 2. Include contacts on ordinary message and call cards, too, with deduplication across apps & excluding Wife
  for (const node of placedNodes) {
    if (isWifeNode(node.label, node.nodeId) || claimedCards.has(node.nodeId)) continue;
    if (node.subjectSuspectId || node.type === 'suspect' || node.type === 'alias' || node.conversationId ||
        (node.visibleAlias && (node.sourceAppId === 'phone' || node.sourceAppId === 'messages' || node.sourceAppId === 'internet-messaging'))) {
      const suspectId = node.subjectSuspectId || node.suspectId || node.nodeId.replace(/^node_suspect_/, '').replace(/^node_/, '');

      // Evidence-only cards (phone bridge, group post, alibi record) are not suspects themselves.
      const canonicalKind = knowledgeGraph?.nodes.find(k => k.nodeId === node.nodeId)?.type;
      if (!node.subjectSuspectId && (canonicalKind === 'bridge_id' || canonicalKind === 'record_clue' || canonicalKind === 'timeline_slot')) {
        continue;
      }

      // Check if this contact alias belongs to an existing suspect in suspectsMap (e.g. the "Khoa BE" alias belongs to suspect_01)
      const existingEntry = Array.from(suspectsMap.values()).find(suspect => {
        if (suspect.id === suspectId) return true;
        if (suspect.displayName === node.label) return true;
        if (node.visibleAlias && suspect.displayName === node.visibleAlias) return true;
        if (suspect.alias && suspect.alias === node.label) return true;
        if (suspect.alias && node.visibleAlias && suspect.alias === node.visibleAlias) return true;

        // Check canonical knowledge graph mapping by nodeId or recordRefId
        if (knowledgeGraph) {
          const kn = knowledgeGraph.nodes.find(k =>
            k.nodeId === node.nodeId ||
            (k.recordRefId && (k.recordRefId === node.recordRefId || k.recordRefId === node.nodeId))
          );
          if (kn?.unmasksToSuspectId && (kn.unmasksToSuspectId === suspect.id || kn.unmasksToSuspectId.includes(suspect.id))) {
            return true;
          }
        }
        return false;
      });

      // If already listed (even from a different app or node), do not add duplicate!
      if (existingEntry) {
        if (!existingEntry.sourceApp && node.sourceAppId) {
          existingEntry.sourceApp = node.sourceAppId;
        }
        continue;
      }

      const isCulprit = suspectId === culpritId || node.nodeId.includes(culpritId) ||
        Boolean(knowledgeGraph?.nodes.find(kn => kn.nodeId === node.nodeId)?.unmasksToSuspectId?.includes(culpritId));

      suspectsMap.set(suspectId, {
        id: isCulprit ? culpritId : suspectId,
        displayName: node.label,
        alias: node.visibleAlias || (node.type === 'alias' ? node.label : undefined),
        roleOrSubtitle: node.subtitle,
        sourceApp: node.sourceAppId,
        avatarName: node.label,
        isCulprit,
        isUnmasked: false,
      });
    }
  }

  return Array.from(suspectsMap.values());
}
