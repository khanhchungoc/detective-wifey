import type { CaseConfig } from '../../shared/contracts/case-schema';
import type { CaseKnowledgeGraph, BoardString } from '../../shared/contracts/knowledge-graph';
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
  /** The level has not yet shown this person's face. */
  faceHidden?: boolean;
}

/**
 * Derives distinct suspects that have been added to the corkboard or tagged evidence.
 */
export function getSuspectsOnBoard({
  placedNodes = [],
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

  // 1. From caseConfig suspectPool
  const suspectPool = caseConfig?.suspectPool ?? [];
  for (const poolItem of suspectPool) {
    if (isWifeNode(poolItem.displayName, poolItem.suspectId)) continue;
    const isCulprit = poolItem.suspectId === culpritId;

    const boardNode = placedNodes.find(node => {
      if (isWifeNode(node.label, node.nodeId)) return false;
      if (node.subjectSuspectId === poolItem.suspectId) return true;
      if (node.suspectId === poolItem.suspectId) return true;
      if (node.nodeId.includes(poolItem.suspectId)) return true;
      if (node.label === poolItem.displayName || poolItem.displayName.includes(node.label)) return true;
      if (knowledgeGraph) {
        const kgNode = knowledgeGraph.nodes.find(kn => kn.nodeId === node.nodeId);
        if (
          kgNode?.unmasksToSuspectId &&
          (kgNode.unmasksToSuspectId === poolItem.suspectId ||
            kgNode.unmasksToSuspectId.includes(poolItem.suspectId))
        ) {
          return true;
        }
      }
      return false;
    });

    const tagged = taggedSuspects.find(tag => tag.suspectId === poolItem.suspectId);

    if (boardNode || tagged) {
      const stripMeta = (raw: string) => raw.split('·')[0].split('(')[0].trim();
      const canonicalSuspectNode = knowledgeGraph?.nodes.find(
        kn =>
          kn.type === 'suspect' &&
          (kn.nodeId === poolItem.suspectId ||
            kn.nodeId === `node_${poolItem.suspectId}` ||
            kn.nodeId.endsWith(`_${poolItem.suspectId}`)),
      );
      const canonicalAliasNode = knowledgeGraph?.nodes.find(
        kn =>
          kn.type === 'alias' &&
          (kn.unmasksToSuspectId === poolItem.suspectId ||
            kn.unmasksToSuspectId === `node_${poolItem.suspectId}` ||
            kn.unmasksToSuspectId?.includes(poolItem.suspectId)),
      );

      let cleanRealName = stripMeta(poolItem.displayName);
      if (
        canonicalSuspectNode?.label &&
        canonicalAliasNode?.label &&
        stripMeta(poolItem.displayName).toLowerCase() === stripMeta(canonicalAliasNode.label).toLowerCase()
      ) {
        cleanRealName = stripMeta(canonicalSuspectNode.label);
      }

      const isSameAsRealName = (str?: string) => {
        if (!str) return false;
        const normA = str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const normB = cleanRealName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
        return normA === normB || normA.includes(normB) || normB.includes(normA);
      };

      let alias: string | undefined;

      // 1. Check knowledge graph for canonical disguise alias (e.g. node_alias_01 for suspect_01)
      if (canonicalAliasNode?.label && !isSameAsRealName(canonicalAliasNode.label)) {
        alias = canonicalAliasNode.label;
      }

      // 2. Check placedNodes for an alias node or disguise label differing from real name
      if (!alias) {
        const disguiseNode = placedNodes.find(n => {
          const belongsToPoolItem =
            n.subjectSuspectId === poolItem.suspectId ||
            n.suspectId === poolItem.suspectId ||
            n.nodeId.includes(poolItem.suspectId) ||
            (knowledgeGraph && knowledgeGraph.nodes.some(kn =>
              (kn.nodeId === n.nodeId || (kn.recordRefId && kn.recordRefId === n.recordRefId)) &&
              kn.unmasksToSuspectId?.includes(poolItem.suspectId)
            ));

          if (!belongsToPoolItem) return false;

          if (n.type === 'alias' && !isSameAsRealName(n.label)) return true;
          if (n.visibleAlias && !isSameAsRealName(n.visibleAlias)) return true;
          return false;
        });

        if (disguiseNode) {
          if (!isSameAsRealName(disguiseNode.label)) {
            alias = disguiseNode.label;
          } else if (!isSameAsRealName(disguiseNode.visibleAlias)) {
            alias = disguiseNode.visibleAlias;
          }
        }
      }

      // 3. Fallback for mock test fixtures (e.g. orderAttribution.test.ts where placed order visibleAlias is expected)
      if (!alias) {
        const fallbackNode = placedNodes.find(n => n.subjectSuspectId === poolItem.suspectId || n.suspectId === poolItem.suspectId);
        alias = fallbackNode?.visibleAlias || tagged?.visibleAlias;
      }

      // Check whether this suspect has been unmasked
      const isUnmaskedByState = unmaskedSuspectIds.some(
        id => id === poolItem.suspectId || id === `node_${poolItem.suspectId}` || id.includes(poolItem.suspectId)
      );
      const isUnmasked = isUnmaskedByState || unmaskedByEvidence.has(poolItem.suspectId);

      // Has any identity card with the real suspect's name actually been placed or tagged?
      // Evidence cards (orders, receipts, bridges) may print the real name but must not unmask the alias.
      const hasRealNameOnBoard = Boolean(
        tagged ||
        placedNodes.some(n => {
          if (isWifeNode(n.label, n.nodeId)) return false;
          if (n.type === 'record_clue' || n.type === 'bridge_id' || n.type === 'timeline_slot') return false;
          const cleanLabel = (n.label || '').toLowerCase();
          return cleanLabel.includes(cleanRealName.toLowerCase()) || n.nodeId === `node_${poolItem.suspectId}`;
        })
      );

      let displayName: string;
      let avatarName: string;

      if (isUnmasked) {
        displayName = cleanRealName;
        avatarName = cleanRealName;
      } else if (!hasRealNameOnBoard && alias) {
        displayName = alias;
        avatarName = alias;
      } else {
        displayName = boardNode?.label || tagged?.displayName || poolItem.displayName;
        avatarName = boardNode?.label || tagged?.displayName || poolItem.displayName;
      }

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
        sourceApp: boardNode?.sourceAppId || tagged?.sourceApp || poolItem.initialDiscoveredApp,
        avatarName,
        isCulprit,
        isUnmasked,
        unmaskedEvidenceHint,
      });
    }
  }

  // 2. Include contacts on ordinary message and call cards, too, with deduplication across apps & excluding Wife
  for (const node of placedNodes) {
    if (isWifeNode(node.label, node.nodeId)) continue;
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

  const pinned = new Set(placedNodes.flatMap(node => [node.recordRefId, ...(node.messages ?? []).map(m => m.recordId)]));
  return Array.from(suspectsMap.values(), suspect => {
    const revealId = suspectPool.find(item => item.suspectId === suspect.id)?.faceRevealRecordId;
    if (!revealId) return suspect;
    if (!pinned.has(revealId)) return { ...suspect, faceHidden: true };
    // Once revealed, show the person's own face, not the photo saved under the disguise.
    const person = knowledgeGraph?.nodes.find(node => node.nodeId === `node_${suspect.id}`)?.label;
    return person ? { ...suspect, avatarName: person.split('(')[0].trim() } : suspect;
  });
}
