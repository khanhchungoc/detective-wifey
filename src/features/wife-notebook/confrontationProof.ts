import type { AppDefinition } from '../../shared/contracts/app-contracts';
import type { CaseGraphEdge } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';

/** One physical piece of evidence laid on the interrogation table. */
export interface ProofCard {
  nodeId: string;
  title: string;
  /** Message text, amount or phone number that carries the proof. */
  snippet?: string;
  imageSrc?: string;
  sourceAppId?: string;
  sourceAppName?: string;
  sourceAppIconAsset?: string;
  sourceAppIcon?: AppDefinition['icon'];
}

/** The two linked cards for every string on the board, keyed by edge ID. */
export type ProofCardsByEdge = Readonly<Record<string, readonly ProofCard[]>>;

type SourceAppLookup = (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset'> | undefined;

export function buildProofCards(
  edges: readonly CaseGraphEdge[],
  placedNodes: readonly PlacedNode[],
  getSourceApp?: SourceAppLookup,
): ProofCardsByEdge {
  const nodes = new Map(placedNodes.map(node => [node.nodeId, node]));
  const toCard = (nodeId: string): ProofCard[] => {
    const node = nodes.get(nodeId);
    if (!node) return [];
    const app = node.sourceAppId ? getSourceApp?.(node.sourceAppId) : undefined;
    return [{
      nodeId,
      title: node.label,
      snippet: node.messages?.map(message => message.text).filter(Boolean).join(' · ') || node.subtitle,
      imageSrc: node.imageSrc,
      sourceAppId: node.sourceAppId,
      sourceAppName: app?.displayName,
      sourceAppIconAsset: app?.iconAsset,
      sourceAppIcon: app?.icon,
    }];
  };
  return Object.fromEntries(
    edges.map(edge => [edge.edgeId, [...toCard(edge.sourceNodeId), ...toCard(edge.targetNodeId)]]),
  );
}
