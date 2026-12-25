import type { AppDefinition } from '../../shared/contracts/app-contracts';
import type { CaseGraphEdge } from '../../shared/contracts/knowledge-graph';
import type { PlacedNode } from './types';

/** One physical piece of evidence laid on the interrogation table. */
export interface ProofCard {
  nodeId: string;
  title: string;
  /** Message text, amount or phone number that carries the proof. */
  snippet?: string;
  /** Phone number printed on both linked cards: the reason why they match. */
  sharedFact?: string;
  imageSrc?: string;
  sourceAppId?: string;
  sourceAppName?: string;
  sourceAppIconAsset?: string;
  sourceAppIcon?: AppDefinition['icon'];
}

/** The two linked cards for every string on the board, keyed by edge ID. */
export type ProofCardsByEdge = Readonly<Record<string, readonly ProofCard[]>>;

type SourceAppLookup = (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset'> | undefined;

const PHONE_NUMBER = /(?<!\d)0\d{9}(?!\d)/g;

/** Phone number that appears in both texts, or undefined. */
export function findSharedPhone(first = '', second = ''): string | undefined {
  const numbers = new Set(second.match(PHONE_NUMBER));
  return first.match(PHONE_NUMBER)?.find(number => numbers.has(number));
}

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
    edges.map(edge => {
      const cards = [...toCard(edge.sourceNodeId), ...toCard(edge.targetNodeId)];
      const sharedFact = findSharedPhone(cards[0]?.snippet, cards[1]?.snippet);
      return [edge.edgeId, cards.map(card => ({ ...card, sharedFact }))];
    }),
  );
}
