import type { CaseConfig, ConfrontationBeatChoice } from '../../shared/contracts/case-schema';
import type { CaseKnowledgeGraph, BoardString, CaseGraphNode } from '../../shared/contracts/knowledge-graph';
import type { TaggedEvidenceItem, PlacedNode } from './types';
import { DEFAULT_CULPRIT_SUSPECT_ID, getSuspectsOnBoard } from './confrontationSuspects';
import { evaluateBoard, getKeyConnectionProgress, getUnmaskingCardIds } from './evidenceEngine';

export { getKeyConnectionProgress } from './evidenceEngine';

export function hasConfrontationScript(
  caseConfig?: CaseConfig,
): caseConfig is CaseConfig & { confrontationScript: NonNullable<CaseConfig['confrontationScript']> } {
  return Boolean(
    caseConfig?.confrontationScript &&
    caseConfig.confrontationScript.opening.length > 0,
  );
}

/**
 * True when the choice is the beat's lead and the board has won that beat.
 * Red herrings and wrong-suspect accusations always evaluate to false.
 */
export function isBeatChoiceSatisfied({
  choice,
  beatId,
  activeEdges,
  knowledgeGraph,
  placedNodes,
  isWrongSuspect = false,
}: {
  choice: ConfrontationBeatChoice;
  beatId: string;
  activeEdges: readonly BoardString[];
  knowledgeGraph?: CaseKnowledgeGraph;
  placedNodes?: readonly PlacedNode[];
  isWrongSuspect?: boolean;
}): boolean {
  if (isWrongSuspect || !choice.isLead) return false;
  return evaluateBoard(knowledgeGraph, activeEdges, placedNodes).wonBeats.has(beatId);
}

function resolveConvictionChance(successRate: number): ConvictionChance {
  if (successRate >= 100) {
    return {
      level: 'very_high',
      label: 'Rất cao',
      genericWord: 'Very high chance',
      displayText: 'Rất cao (Very high chance)',
    };
  }
  if (successRate >= 50) {
    return {
      level: 'high',
      label: 'Cao',
      genericWord: 'High chance',
      displayText: 'Cao (High chance)',
    };
  }
  if (successRate > 0) {
    return {
      level: 'low',
      label: 'Thấp',
      genericWord: 'Low',
      displayText: 'Thấp (Low)',
    };
  }
  return {
    level: 'very_low',
    label: 'Rất thấp',
    genericWord: 'Very low',
    displayText: 'Rất thấp (Very low)',
  };
}

export interface ClueInfo {
  id: string;
  title: string;
  sourceApp?: string;
  snippet?: string;
  clueRefId?: string;
}

export interface VerifiedStringItem {
  id: string;
  sourceTitle: string;
  targetTitle: string;
  sourceApp?: string;
  targetApp?: string;
  sourceSnippet?: string;
  targetSnippet?: string;
  relationship: string;
  relationshipLabel?: string;
  isSmokingGun: boolean;
  isConnectedToSuspect?: boolean;
  hint?: string;
}

export type ConvictionChanceLevel = 'very_low' | 'low' | 'high' | 'very_high';

export interface ConvictionChance {
  level: ConvictionChanceLevel;
  label: string;       // e.g. "Rất thấp"
  genericWord: string; // e.g. "Very low"
  displayText: string; // e.g. "Rất thấp (Very low)"
}

export interface ConfrontationPreflightInfo {
  /** Set by the confirm flow: lives remaining, the total, and pins that have no string yet. */
  strikesLeft?: number;
  maxStrikes?: number;
  needsStrings?: boolean;
  accusedSuspectId?: string;
  accusedSuspectName?: string;
  accusedSuspectAlias?: string;
  isWrongSuspect: boolean;
  totalClues: number;
  cluesFound: number;
  cluesFoundDisplay: string; // e.g. "7/10 manh mối" or "Không áp dụng"
  cluesFoundPercent: number;
  successRate: number;
  convictionChance: ConvictionChance;
  potentialStars: 0 | 1 | 2 | 3;
  isLowSuccessRate: boolean;
  verifiedCluesList: ClueInfo[];
  verifiedStringsList: VerifiedStringItem[];
}

export interface ConfrontationEvaluationParams {
  caseConfig: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  activeEdges: BoardString[];
  unmaskedSuspectIds: string[];
  currentStrikes: number;
  accusedSuspectId?: string;
  placedNodes?: PlacedNode[];
  taggedSuspects?: TaggedEvidenceItem[];
  totalClues?: number;
  cluesFound?: number;
  rngRoll?: number; // 0..100, if omitted Math.random() * 100
}

export interface ConfrontationEvaluationResult {
  stars: 0 | 1 | 2 | 3;
  verifiedSmokingGunCount: number;
  requiredSmokingGunCount: number;
  totalClues: number;
  cluesFound: number;
  successRate: number;
  convictionChance: ConvictionChance;
  rngRoll: number;
  isRngSuccess: boolean;
  husbandName: string;
  husbandDialogue: string;
  husbandMood: 'confident' | 'surprised' | 'nervous' | 'broken';
  wifeTitle?: string;
  narrativeRoast?: string;
  isRedHerringAccusation: boolean;
  accusedSuspectName?: string;
  newStrikesRemaining: number;
  isMaxStrikesReached: boolean;
}

/** The level's own answer for accusing this person: their red herring question's denial. */
function findRedHerringRoast(caseConfig: CaseConfig, suspectId: string): string {
  const herring = caseConfig.confrontationScript?.beats
    .flatMap(beat => beat.choices)
    .find(choice => !choice.isLead && choice.aboutSuspectId === suspectId);
  return herring?.onFalse.husbandLine ||
    caseConfig.groundTruth.overJealousRoast ||
    'Em đa nghi quá rồi! Người ta chỉ là đồng nghiệp bình thường thôi mà!';
}

/**
 * Evidence card ids that are tied to the accused: the pinned identity cards, both ends of every link that
 * unmasks them on its own (same rule as the suspect picker), and everything reachable from those.
 */
function collectLinkedNodeIds(
  seedIds: ReadonlySet<string>,
  edges: readonly BoardString[],
  placedNodeIds: ReadonlySet<string>,
): Set<string> {
  const linked = new Set(seedIds);
  const pending = [...linked];
  for (const nodeId of pending) {
    for (const edge of edges) {
      const otherId = edge.sourceNodeId === nodeId ? edge.targetNodeId
        : edge.targetNodeId === nodeId ? edge.sourceNodeId : undefined;
      if (otherId && placedNodeIds.has(otherId) && !linked.has(otherId)) {
        linked.add(otherId);
        pending.push(otherId);
      }
    }
  }
  return linked;
}

/**
 * Computes preflight details and RNG success probability based on clues found.
 *
 * Rules:
 * - < 50% (< 5 clues of 10): 0% success (Guaranteed fail -> 0 stars, +1 strike, warning shown).
 * - 5-8 clues (50%-80%): Success rate rises from 0% to 90% -> 1 star victory on success.
 * - 9 clues (90%): 100% success -> 2 stars victory.
 * - 10 clues (100%): 100% success -> 3 stars victory.
 * - If successRate < 50%: isLowSuccessRate is true (prompts warning popup).
 */
export function calculateConfrontationPreflight({
  caseConfig,
  knowledgeGraph,
  activeEdges,
  placedNodes = [],
  taggedSuspects = [],
  accusedSuspectId,
  totalClues = 10,
  explicitCluesFound,
  unmaskedSuspectIds = [],
}: {
  caseConfig?: CaseConfig;
  knowledgeGraph?: CaseKnowledgeGraph;
  activeEdges: BoardString[];
  placedNodes?: PlacedNode[];
  taggedSuspects?: TaggedEvidenceItem[];
  accusedSuspectId?: string;
  totalClues?: number;
  explicitCluesFound?: number;
  unmaskedSuspectIds?: string[];
}): ConfrontationPreflightInfo {
  const culpritId = caseConfig?.groundTruth?.culpritSuspectId ?? DEFAULT_CULPRIT_SUSPECT_ID;

  // If accusedSuspectId is not provided, default to culpritId for backward compatibility
  const effectiveSuspectId = accusedSuspectId || culpritId;
  const isWrongSuspect = Boolean(
    accusedSuspectId &&
    effectiveSuspectId !== culpritId &&
    !effectiveSuspectId.includes(culpritId) &&
    !culpritId.includes(effectiveSuspectId),
  );

  // Derive suspect display details
  const derivedSuspect = getSuspectsOnBoard({
    placedNodes,
    taggedSuspects,
    caseConfig,
    knowledgeGraph,
    edges: activeEdges,
    unmaskedSuspectIds,
  }).find(suspect => suspect.id === effectiveSuspectId);
  let accusedSuspectName = derivedSuspect?.displayName;
  let accusedSuspectAlias: string | undefined = derivedSuspect?.alias;

  const poolSuspect = caseConfig?.suspectPool?.find(s => s.suspectId === effectiveSuspectId);
  if (poolSuspect && !accusedSuspectName) {
    accusedSuspectName = poolSuspect.displayName;
  }
  const suspectNode = placedNodes.find(
    n => n.subjectSuspectId === effectiveSuspectId || n.suspectId === effectiveSuspectId ||
      n.nodeId.includes(effectiveSuspectId) ||
      (poolSuspect && n.label.includes(poolSuspect.displayName)),
  );
  if (suspectNode) {
    if (!accusedSuspectName) accusedSuspectName = suspectNode.label;
    if (!accusedSuspectAlias) {
      accusedSuspectAlias = suspectNode.visibleAlias || (suspectNode.type === 'alias' ? suspectNode.label : undefined);
    }
  }
  if (!accusedSuspectAlias && effectiveSuspectId === culpritId) {
    accusedSuspectAlias = knowledgeGraph?.nodes.find(n =>
      n.type === 'alias' && n.unmasksToSuspectId?.includes(culpritId))?.label;
  }

  // 1. Identify true strings & placed evidence reachable from this suspect
  const board = evaluateBoard(knowledgeGraph, activeEdges, placedNodes);
  const redStrings = new Set(board.redStringIds);
  const canonicalActiveEdges = activeEdges.filter(edge => board.links.has(edge.edgeId));

  const placedNodeIds = new Set(placedNodes.map(node => node.nodeId));
  const unmasksToAccused = (nodeId: string) =>
    knowledgeGraph?.nodes.find(n => n.nodeId === nodeId)?.unmasksToSuspectId?.includes(effectiveSuspectId) ?? false;
  const identityNodeIds = placedNodes.filter(node =>
    (node.type === 'suspect' || node.type === 'alias' || node.isExplicitConversationPin) && (
      node.suspectId === effectiveSuspectId || node.nodeId === effectiveSuspectId ||
      node.nodeId === `node_${effectiveSuspectId}` || unmasksToAccused(node.nodeId) ||
      ((node.type === 'suspect' || node.type === 'alias') && node.label === accusedSuspectName)),
  ).map(node => node.nodeId);
  const connectedNodeIds = collectLinkedNodeIds(new Set(identityNodeIds), canonicalActiveEdges, placedNodeIds);

  // Records that together prove the accused's name carry it with no suspect card on them.
  // Listing only: the clue count and the score keep using connectedNodeIds.
  const identifyingNodeIds = isWrongSuspect || !knowledgeGraph
    ? [] : getUnmaskingCardIds(knowledgeGraph, board, effectiveSuspectId);
  const listedNodeIds = collectLinkedNodeIds(
    new Set([...connectedNodeIds, ...identifyingNodeIds]), canonicalActiveEdges, placedNodeIds,
  );

  const PHONE_NUMBER_PATTERN = /(?<!\d)(?:\+84|0)(?:[ .-]?\d){9}(?!\d)/;

  const getRelationshipLabel = (
    relationship: string,
    sourceTitle: string,
    targetTitle: string,
    sourceApp?: string,
    targetApp?: string,
  ): string => {
    const combined = `${sourceTitle} ${targetTitle}`.toLowerCase();
    if (relationship === 'contradicts_alibi') return 'Mâu thuẫn lời khai';
    if (relationship === 'occurred_at') return 'Trùng mốc thời gian';
    if (relationship === 'bridges_identity') {
      const isBankingLink =
        sourceApp === 'banking' ||
        targetApp === 'banking' ||
        combined.includes('tiền') ||
        combined.includes('hoàn') ||
        combined.includes('ngân hàng') ||
        combined.includes('techcornbank') ||
        combined.includes('thẻ phụ') ||
        combined.includes('giao dịch');
      if (isBankingLink) {
        return 'Khớp dòng tiền';
      }
      const bothArePhoneTitles =
        PHONE_NUMBER_PATTERN.test(sourceTitle) && PHONE_NUMBER_PATTERN.test(targetTitle);
      const hasPhoneKeyword =
        combined.includes('sđt') ||
        combined.includes('điện thoại') ||
        combined.includes('cuộc gọi');
      if (hasPhoneKeyword || bothArePhoneTitles) {
        return 'Trùng số liên hệ';
      }
      return 'Khớp danh tính';
    }
    return 'Mắt xích liên kết';
  };

  const isNodeForDifferentSuspect = (node: PlacedNode | CaseGraphNode | undefined): boolean => {
    if (!node) return false;
    const nodeSuspectId =
      ('subjectSuspectId' in node && node.subjectSuspectId) ||
      ('suspectId' in node && node.suspectId) ||
      undefined;
    if (nodeSuspectId && nodeSuspectId !== effectiveSuspectId && !nodeSuspectId.includes(effectiveSuspectId)) {
      return Boolean(
        caseConfig?.suspectPool?.some(s => s.suspectId === nodeSuspectId) ||
        node.type === 'suspect',
      );
    }
    return false;
  };

  const getConciseNodeSnippet = (node: PlacedNode | CaseGraphNode | undefined): string | undefined => {
    if (!node) return undefined;
    if ('messages' in node && node.messages?.length) {
      return node.messages.map(m => m.text).filter(Boolean).join(' · ');
    }
    return node.subtitle;
  };

  const verifiedStringsList: VerifiedStringItem[] = [];

  for (const edge of canonicalActiveEdges) {
    const links = board.links.get(edge.edgeId)!;
    const link = links.find(item => item.relationship === 'contradicts_alibi') ?? links[0];
    const sourcePlaced = placedNodes.find(n => n.nodeId === edge.sourceNodeId);
    const targetPlaced = placedNodes.find(n => n.nodeId === edge.targetNodeId);
    const sourceNode = sourcePlaced || knowledgeGraph?.nodes.find(n => n.nodeId === edge.sourceNodeId);
    const targetNode = targetPlaced || knowledgeGraph?.nodes.find(n => n.nodeId === edge.targetNodeId);

    const sourceTitle = sourceNode?.label || edge.sourceNodeId;
    const targetTitle = targetNode?.label || edge.targetNodeId;
    const bothPlaced = placedNodeIds.has(edge.sourceNodeId) && placedNodeIds.has(edge.targetNodeId);
    const isCulpritProof =
      !isWrongSuspect &&
      (link.relationship === 'contradicts_alibi' || redStrings.has(edge.edgeId)) &&
      bothPlaced &&
      !isNodeForDifferentSuspect(sourceNode) &&
      !isNodeForDifferentSuspect(targetNode);
    const isConnectedToSuspect =
      (listedNodeIds.has(edge.sourceNodeId) && listedNodeIds.has(edge.targetNodeId)) ||
      isCulpritProof;

    verifiedStringsList.push({
      id: edge.edgeId,
      sourceTitle,
      targetTitle,
      sourceApp: sourceNode?.sourceAppId,
      targetApp: targetNode?.sourceAppId,
      sourceSnippet: getConciseNodeSnippet(sourceNode),
      targetSnippet: getConciseNodeSnippet(targetNode),
      relationship: link.relationship,
      relationshipLabel: getRelationshipLabel(
        link.relationship,
        sourceTitle,
        targetTitle,
        sourceNode?.sourceAppId,
        targetNode?.sourceAppId,
      ),
      isSmokingGun: redStrings.has(edge.edgeId),
      isConnectedToSuspect,
      hint: link.explanationRoastHint,
    });
  }

  const verifiedCluesList: ClueInfo[] = [];
  const seenClueKeys = new Set<string>();
  for (const node of placedNodes) {
    if (!connectedNodeIds.has(node.nodeId) || !canonicalActiveEdges.some(edge =>
      (edge.sourceNodeId === node.nodeId && placedNodeIds.has(edge.targetNodeId)) ||
      (edge.targetNodeId === node.nodeId && placedNodeIds.has(edge.sourceNodeId)),
    )) continue;
    if (node.type === 'suspect' || (node.type === 'alias' && !node.messages?.length && !node.subtitle)) continue;
    const key = `${node.sourceAppId || ''}:${node.recordRefId || node.nodeId}`;
    if (seenClueKeys.has(key)) continue;
    seenClueKeys.add(key);
    const tag = taggedSuspects.find(item => item.sourceApp === node.sourceAppId &&
      ((node.recordRefId && item.evidence?.recordId === node.recordRefId) ||
        (node.conversationId && item.conversationId === node.conversationId)),
    );
    verifiedCluesList.push({
      id: key,
      title: node.label,
      sourceApp: node.sourceAppId,
      snippet: node.messages?.map(message => message.text).filter(Boolean).join(' · ') ||
        node.subtitle || tag?.evidence?.snippet,
      clueRefId: node.clueRefId,
    });
  }

  // 3. Clue Count & Progress Calculation
  let cluesFound: number;
  let cluesFoundDisplay: string;
  let cluesFoundPercent: number;
  let successRate: number;
  let potentialStars: 0 | 1 | 2 | 3;
  let convictionChance: ConvictionChance;

  if (isWrongSuspect) {
    // Wrong suspect: Clue count is NOT APPLICABLE towards convicting husband of affair with this person.
    cluesFound = 0;
    cluesFoundDisplay = 'Không áp dụng';
    cluesFoundPercent = 0;
    successRate = 0;
    potentialStars = 0;
    convictionChance = resolveConvictionChance(0);
  } else if (explicitCluesFound === undefined && hasConfrontationScript(caseConfig)) {
    // Scripted interrogation requires every beat's canonical edge(s) to succeed; partial chains stay < 100%.
    const beats = caseConfig.confrontationScript.beats;
    const totalBeats = beats.length;
    const satisfiedBeats = beats.filter(beat =>
      beat.choices.some(choice => choice.isLead) && board.wonBeats.has(beat.beatId),
    ).length;
    const isAllBeatsSatisfied = totalBeats === 0 || satisfiedBeats === totalBeats;
    successRate = isAllBeatsSatisfied
      ? 100
      : Math.min(99, Math.round((satisfiedBeats / totalBeats) * 100));
    potentialStars = isAllBeatsSatisfied ? 3 : 0;
    cluesFound = isAllBeatsSatisfied
      ? totalClues
      : Math.max(0, Math.min(totalClues - 1, Math.round((satisfiedBeats / totalBeats) * totalClues)));
    cluesFound = Math.max(0, Math.min(totalClues, cluesFound));
    cluesFoundDisplay = `${cluesFound}/${totalClues} manh mối`;
    cluesFoundPercent = Math.round((cluesFound / totalClues) * 100);
    convictionChance = resolveConvictionChance(successRate);
  } else {
    // Correct culprit (non-scripted fallback): Clue count is based strictly on actual clues found
    const { verifiedCount: distinctSmokingGunCount, requiredCount } =
      getKeyConnectionProgress(activeEdges, knowledgeGraph, placedNodes);

    // US-016 AC 6: every question won yields watertight 3-star victory
    const isCompleteSmokingGunChain = requiredCount > 0 && distinctSmokingGunCount === requiredCount;

    const smokingGunClueFloor = isCompleteSmokingGunChain
      ? 10
      : distinctSmokingGunCount >= 2
        ? 9
        : distinctSmokingGunCount === 1
          ? 5
          : 0;

    if (explicitCluesFound !== undefined) {
      cluesFound = explicitCluesFound;
    } else {
      // Without enough verified smoking-gun links, ordinary clues alone cannot auto-reach 2-3 stars or 100%.
      const maxClueCap = isCompleteSmokingGunChain
        ? totalClues
        : distinctSmokingGunCount >= 2
          ? Math.min(totalClues - 1, 9)
          : Math.min(totalClues - 2, 8);
      const cappedClueCount = Math.min(maxClueCap, verifiedCluesList.length);
      cluesFound = Math.max(cappedClueCount, smokingGunClueFloor);
    }

    cluesFound = Math.max(0, Math.min(totalClues, cluesFound));
    cluesFoundDisplay = `${cluesFound}/${totalClues} manh mối`;
    cluesFoundPercent = Math.round((cluesFound / totalClues) * 100);

    if (cluesFound < 5) {
      successRate = 0;
      potentialStars = 0;
    } else if (cluesFound >= 5 && cluesFound <= 8) {
      // 5-8 clues: 30% to 90%
      successRate = Math.round(30 + ((cluesFound - 5) / 3) * 60);
      potentialStars = 1;
    } else if (cluesFound === 9) {
      // 9 clues: 100% -> 2 stars
      successRate = 100;
      potentialStars = 2;
    } else {
      // 10 clues: 100% -> 3 stars
      successRate = 100;
      potentialStars = 3;
    }
    convictionChance = resolveConvictionChance(successRate);
  }

  const isLowSuccessRate = successRate < 50;

  return {
    accusedSuspectId: effectiveSuspectId,
    accusedSuspectName,
    accusedSuspectAlias,
    isWrongSuspect,
    totalClues,
    cluesFound,
    cluesFoundDisplay,
    cluesFoundPercent,
    successRate,
    convictionChance,
    potentialStars,
    isLowSuccessRate,
    verifiedCluesList,
    verifiedStringsList,
  };
}

/**
 * Pure evaluation engine for Anytime Confrontation (US-016).
 * Analyzes active corkboard edges, clue counts, and RNG roll.
 */
export function evaluateConfrontation({
  caseConfig,
  knowledgeGraph,
  activeEdges,
  unmaskedSuspectIds,
  currentStrikes,
  accusedSuspectId,
  placedNodes,
  taggedSuspects,
  totalClues = 10,
  cluesFound: explicitCluesFound,
  rngRoll,
}: ConfrontationEvaluationParams): ConfrontationEvaluationResult {
  const husbandName = caseConfig.husband.shortName;
  const groundTruth = caseConfig.groundTruth;
  const culpritId = groundTruth.culpritSuspectId;

  // 1. Questions the board has won
  const { verifiedCount, requiredCount } = getKeyConnectionProgress(activeEdges, knowledgeGraph, placedNodes);

  // 3. Preflight & RNG Calculation
  const preflight = calculateConfrontationPreflight({
    caseConfig,
    knowledgeGraph,
    activeEdges,
    placedNodes,
    taggedSuspects,
    accusedSuspectId,
    totalClues,
    explicitCluesFound,
  });

  const actualRngRoll = rngRoll !== undefined ? rngRoll : Math.random() * 100;
  const isRngSuccess = actualRngRoll < preflight.successRate;

  // 4. Check for red-herring suspect accusations
  let isRedHerringAccusation = false;
  let accusedSuspectName: string | undefined = preflight.accusedSuspectName;
  let redHerringRoast: string | undefined;

  if (preflight.isWrongSuspect && accusedSuspectId) {
    isRedHerringAccusation = true;
    redHerringRoast = findRedHerringRoast(caseConfig, accusedSuspectId);
  } else if ((!isRngSuccess || preflight.potentialStars === 0) && caseConfig.suspectPool) {
    for (const suspect of caseConfig.suspectPool) {
      if (suspect.suspectId === culpritId) continue;

      const isConnected = activeEdges.some(
        e => e.sourceNodeId.includes(suspect.suspectId) || e.targetNodeId.includes(suspect.suspectId),
      );
      const isUnmasked = unmaskedSuspectIds.some(id => id.includes(suspect.suspectId));

      if (isConnected || isUnmasked) {
        isRedHerringAccusation = true;
        accusedSuspectName = suspect.displayName;
        redHerringRoast = findRedHerringRoast(caseConfig, suspect.suspectId);
        break;
      }
    }
  }

  // 5. Calculate final stars, dialogue, and husband mood
  let stars: 0 | 1 | 2 | 3;
  let husbandDialogue: string;
  let husbandMood: 'confident' | 'surprised' | 'nervous' | 'broken';
  let wifeTitle: string | undefined;
  let narrativeRoast: string | undefined;

  // More stars, later question: the admission comes from that question's scripted reply.
  const admissions = (caseConfig.confrontationScript?.beats ?? [])
    .flatMap(beat => beat.choices.find(choice => choice.isLead)?.onTrue?.husbandLine ?? []);
  const admission = (fromLast: number) => admissions[Math.max(0, admissions.length - fromLast)] ?? 'Anh xin lỗi...';

  if (isRngSuccess && preflight.potentialStars > 0 && !isRedHerringAccusation) {
    stars = preflight.potentialStars;

    if (stars === 3) {
      // 3 Stars: Watertight victory (Bắt quả tang trọn vẹn)
      husbandMood = 'broken';
      husbandDialogue = admission(1);
      wifeTitle =
        groundTruth.wifeTitle ||
        (groundTruth.verdict === 'sugar_relationship'
          ? 'Khắc tinh Sugar Mommy'
          : groundTruth.verdict === 'innocent'
            ? 'Vợ hiền thấu tình đạt lý'
            : 'Nữ thám tử ghen tuông');
      narrativeRoast = groundTruth.narrativeRoast;
    } else if (stars === 2) {
      // 2 Stars: Partial victory (Đã vạch trần một phần)
      husbandMood = 'nervous';
      husbandDialogue = admission(2);
    } else {
      // 1 Star: Partial victory (Thắng non)
      husbandMood = 'surprised';
      husbandDialogue = admission(3);
    }
  } else {
    // 0 Stars: Premature confrontation failure, wrong suspect, or RNG roll failed
    stars = 0;
    husbandMood = 'confident';
    if (isRedHerringAccusation && redHerringRoast) {
      husbandDialogue = redHerringRoast;
    } else {
      husbandDialogue =
        'Em lại lướt TikTok drama rồi đa nghi đúng không? Anh đi làm cả ngày mệt mỏi, em lại tra khảo anh chuyện vô căn cứ!';
    }
  }

  // 6. Suspicion strike calculation for 0-star premature confrontations
  const newStrikesRemaining = stars === 0 ? Math.max(0, currentStrikes - 1) : currentStrikes;
  const isMaxStrikesReached = stars === 0 && newStrikesRemaining === 0;

  return {
    stars,
    verifiedSmokingGunCount: verifiedCount,
    requiredSmokingGunCount: requiredCount,
    totalClues: preflight.totalClues,
    cluesFound: preflight.cluesFound,
    successRate: preflight.successRate,
    convictionChance: preflight.convictionChance,
    rngRoll: actualRngRoll,
    isRngSuccess,
    husbandName,
    husbandDialogue,
    husbandMood,
    wifeTitle,
    narrativeRoast,
    isRedHerringAccusation,
    accusedSuspectName,
    newStrikesRemaining,
    isMaxStrikesReached,
  };
}
