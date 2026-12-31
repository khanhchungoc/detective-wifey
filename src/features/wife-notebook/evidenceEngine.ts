/**
 * Single source of the evidence rules: which true links a string carries, how cards group per beat,
 * which evidence is proven and which beats are won. The game grades evidence, not strings.
 */
import type {
  BoardString,
  CaseEvidence,
  CaseGraphEdge,
  CaseGraphNode,
  CaseKnowledgeGraph,
  CombinedEvidence,
} from '../../shared/contracts/knowledge-graph';
import { areNodesConnected } from './graphEngine';

export type BeatWin = 'undeniable' | 'combined';

/** Cards of one beat joined by strings that carry a link of that beat. */
export interface EvidenceGroup {
  beatId: string;
  cardIds: string[];
  stringIds: string[];
  nodeIds: Set<string>;
  provenIds: string[];
}

export interface BoardEvaluation {
  /** True links per string id. A string with none has no entry. */
  links: Map<string, CaseGraphEdge[]>;
  groups: EvidenceGroup[];
  provenIds: Set<string>;
  combinedPairs: CombinedEvidence[];
  wonBeats: Map<string, BeatWin>;
  redStringIds: string[];
  contradictionStringIds: string[];
}

const PHONE_PATTERN = /(?<!\d)(?:\+84|0)(?:[ .-]?\d){9}(?!\d)/g;

const recordRefs = (node?: CaseGraphNode) =>
  [node?.recordRefId, ...(node?.alternateRecordRefIds ?? [])].filter((ref): ref is string => Boolean(ref));

/**
 * A pinned card stands for every graph node it can prove: its own id, its conversation,
 * and each pinned message (one thread card may carry several graph records).
 */
export function getCardNodeIds(
  graph: CaseKnowledgeGraph,
  cardId: string,
  cards: readonly CaseGraphNode[] = [],
): string[] {
  const ids = [cardId];
  const card = cards.find(node => node.nodeId === cardId);
  const graphNode = graph.nodes.find(node => node.nodeId === cardId);
  const app = card?.sourceAppId ?? graphNode?.sourceAppId;
  const refs = new Set<string>([
    ...[card?.recordRefId, card?.conversationId].filter((ref): ref is string => Boolean(ref)),
    ...recordRefs(graphNode),
    ...(card?.messages?.map(message => message.recordId) ?? []),
  ]);
  for (const node of graph.nodes) {
    if (node.nodeId === cardId || !recordRefs(node).some(ref => refs.has(ref))) continue;
    if (!node.sourceAppId || !app || node.sourceAppId === app) ids.push(node.nodeId);
  }
  return ids;
}

function cardPhones(card?: CaseGraphNode): string[] {
  const text = [card?.subtitle, ...(card?.messages?.map(message => message.text) ?? [])].filter(Boolean).join('\n');
  return (text.match(PHONE_PATTERN) ?? []).map(phone => phone.replace(/[ .-]/g, '').replace(/^\+84/, '0'));
}

/** Every true link that the string between two cards carries. */
export function getStringLinks(
  graph: CaseKnowledgeGraph,
  string: Pick<BoardString, 'sourceNodeId' | 'targetNodeId'>,
  cards: readonly CaseGraphNode[] = [],
): CaseGraphEdge[] {
  const source = cards.find(node => node.nodeId === string.sourceNodeId);
  const target = cards.find(node => node.nodeId === string.targetNodeId);
  // An order is tied to a phone only when the pinned phone record shows the order's own number.
  const order = source?.sourceAppId === 'ecommerce' && target?.sourceAppId === 'phone' ? source
    : target?.sourceAppId === 'ecommerce' && source?.sourceAppId === 'phone' ? target : undefined;
  if (order) {
    const phone = order === source ? target : source;
    const numbers = cardPhones(phone);
    if (!cardPhones(order).some(number => numbers.includes(number))) return [];
    // Any phone record (contact or call) with the order's number backs the order's phone bridge.
    const orderIds = getCardNodeIds(graph, order.nodeId, cards);
    const isPhoneNode = (nodeId: string) => graph.nodes.find(node => node.nodeId === nodeId)?.sourceAppId === 'phone';
    return graph.edges.filter(edge => edge.relationship === 'bridges_identity' && (
      (orderIds.includes(edge.sourceNodeId) && isPhoneNode(edge.targetNodeId)) ||
      (orderIds.includes(edge.targetNodeId) && isPhoneNode(edge.sourceNodeId))
    ));
  }
  const a = getCardNodeIds(graph, string.sourceNodeId, cards);
  const b = getCardNodeIds(graph, string.targetNodeId, cards);
  return graph.edges.filter(edge =>
    (a.includes(edge.sourceNodeId) && b.includes(edge.targetNodeId)) ||
    (b.includes(edge.sourceNodeId) && a.includes(edge.targetNodeId)));
}

/** Creates the string between two cards. It does not matter whether it is true; grading reads the graph. */
export function createEdgeBetweenNodes(
  graph: CaseKnowledgeGraph,
  existing: readonly BoardString[],
  nodeAId: string,
  nodeBId: string,
  cards: readonly CaseGraphNode[] = [],
): { newEdge: BoardString | null; isDuplicate: boolean } {
  if (nodeAId === nodeBId) return { newEdge: null, isDuplicate: false };
  if (areNodesConnected(existing, nodeAId, nodeBId)) return { newEdge: null, isDuplicate: true };
  const links = getStringLinks(graph, { sourceNodeId: nodeAId, targetNodeId: nodeBId }, cards);
  const relationship = links.some(link => link.relationship === 'contradicts_alibi')
    ? 'contradicts_alibi'
    : links[0]?.relationship ?? 'bridges_identity';
  return {
    newEdge: { edgeId: getStringId(nodeAId, nodeBId), sourceNodeId: nodeAId, targetNodeId: nodeBId, relationship },
    isDuplicate: false,
  };
}

/** One card pair has one string, so the pair names it. */
export function getStringId(nodeAId: string, nodeBId: string): string {
  return `string:${[nodeAId, nodeBId].sort().join('|')}`;
}

function buildGroups(
  graph: CaseKnowledgeGraph,
  strings: readonly BoardString[],
  links: ReadonlyMap<string, CaseGraphEdge[]>,
  cards: readonly CaseGraphNode[],
): EvidenceGroup[] {
  const beatIds = new Set([...links.values()].flat().map(link => link.beatId));
  return [...beatIds].flatMap(beatId => {
    const carriers = strings.filter(string => links.get(string.edgeId)?.some(link => link.beatId === beatId));
    const groups: Array<{ cardIds: Set<string>; strings: BoardString[] }> = [];
    for (const string of carriers) {
      const ends = [string.sourceNodeId, string.targetNodeId];
      const touching = groups.filter(group => ends.some(id => group.cardIds.has(id)));
      for (const group of touching) groups.splice(groups.indexOf(group), 1);
      groups.push({
        cardIds: new Set([...ends, ...touching.flatMap(group => [...group.cardIds])]),
        strings: [string, ...touching.flatMap(group => group.strings)],
      });
    }
    return groups.map(group => {
      const nodeIds = new Set([
        ...[...group.cardIds].flatMap(cardId => getCardNodeIds(graph, cardId, cards)),
        // The number rule lets a call record stand in for the phone node of the link it carries.
        ...group.strings.flatMap(string => (links.get(string.edgeId) ?? [])
          .filter(link => link.beatId === beatId)
          .flatMap(link => [link.sourceNodeId, link.targetNodeId])),
      ]);
      return {
        beatId,
        cardIds: [...group.cardIds],
        stringIds: group.strings.map(string => string.edgeId),
        nodeIds,
        provenIds: graph.evidence
          .filter(evidence => evidence.beatId === beatId &&
            evidence.proofs.some(proof => proof.every(nodeId => nodeIds.has(nodeId))))
          .map(evidence => evidence.evidenceId),
      };
    });
  });
}

export function evaluateBoard(
  graph: CaseKnowledgeGraph | undefined,
  strings: readonly BoardString[],
  cards: readonly CaseGraphNode[] = [],
): BoardEvaluation {
  const links = new Map<string, CaseGraphEdge[]>();
  for (const string of graph ? strings : []) {
    const carried = getStringLinks(graph!, string, cards);
    if (carried.length > 0) links.set(string.edgeId, carried);
  }
  const groups = graph ? buildGroups(graph, strings, links, cards) : [];
  const provenIds = new Set(groups.flatMap(group => group.provenIds));
  const combinedPairs = (graph?.combinedEvidence ?? []).filter(pair => pair.evidenceIds.every(id => provenIds.has(id)));
  const isUndeniable = (evidenceId: string) =>
    graph!.evidence.some(evidence => evidence.evidenceId === evidenceId && evidence.strength === 'undeniable');

  const wonBeats = new Map<string, BeatWin>(combinedPairs.map(pair => [pair.beatId, 'combined']));
  for (const group of groups) {
    if (group.provenIds.some(isUndeniable)) wonBeats.set(group.beatId, 'undeniable');
  }
  const paired = new Set(combinedPairs.flatMap(pair => pair.evidenceIds));
  const red = new Set(groups
    .filter(group => group.provenIds.some(id => isUndeniable(id) || paired.has(id)))
    .flatMap(group => group.stringIds));

  return {
    links,
    groups,
    provenIds,
    combinedPairs,
    wonBeats,
    redStringIds: strings.map(string => string.edgeId).filter(id => red.has(id)),
    contradictionStringIds: [...links]
      .filter(([, carried]) => carried.some(link => link.relationship === 'contradicts_alibi'))
      .map(([id]) => id),
  };
}

/** How many questions the board has won, out of all questions of the level. */
export function getKeyConnectionProgress(
  strings: readonly BoardString[],
  graph?: CaseKnowledgeGraph,
  cards: readonly CaseGraphNode[] = [],
): { verifiedCount: number; requiredCount: number } {
  return {
    verifiedCount: evaluateBoard(graph, strings, cards).wonBeats.size,
    requiredCount: new Set(graph?.evidence.map(evidence => evidence.beatId)).size,
  };
}

const provenEvidence = (graph: CaseKnowledgeGraph, state: BoardEvaluation): CaseEvidence[] =>
  graph.evidence.filter(evidence => state.provenIds.has(evidence.evidenceId));

/** Suspects whose real name the proven evidence reveals. */
export function getUnmaskedByEvidence(graph: CaseKnowledgeGraph, state: BoardEvaluation): Set<string> {
  return new Set(provenEvidence(graph, state).flatMap(evidence => evidence.unmasksSuspectId ?? []));
}

/** Cards in the groups that reveal this suspect's name. */
export function getUnmaskingCardIds(graph: CaseKnowledgeGraph, state: BoardEvaluation, suspectId: string): string[] {
  const revealing = new Set(graph.evidence
    .filter(evidence => evidence.unmasksSuspectId === suspectId)
    .map(evidence => evidence.evidenceId));
  return state.groups.filter(group => group.provenIds.some(id => revealing.has(id))).flatMap(group => group.cardIds);
}

/** Suspect profile nodes and their disguise nodes that the board has unmasked. */
export function evaluateUnmaskedSuspects(
  graph: CaseKnowledgeGraph,
  strings: readonly BoardString[],
  cards: readonly CaseGraphNode[] = [],
): string[] {
  return [...getUnmaskedByEvidence(graph, evaluateBoard(graph, strings, cards))].flatMap(suspectId => {
    const profileId = `node_${suspectId}`;
    return [profileId, ...graph.nodes
      .filter(node => node.type === 'alias' && node.unmasksToSuspectId === profileId)
      .map(node => node.nodeId)];
  });
}
