/**
 * Declarative Knowledge Graph Schema (System Scope 1C / US-015)
 * Defines typed nodes and edges for the Wife's Detective Corkboard Node Canvas.
 */

export type GraphNodeType =
  | 'suspect'          // Canonical suspect profile (e.g., Hương Marketing)
  | 'alias'            // Disguised contact or handle (e.g., Anh Tuấn Thợ Điện)
  | 'bridge_id'        // Shared identifier (e.g., phone number, bank legal name)
  | 'record_clue'      // App record with evidence (e.g., Shopee dress order, Cơm Niêu receipt)
  | 'timeline_slot';   // Time marker (e.g., 20:46 vs 20:48)

export type GraphEdgeType =
  | 'uses_alias'          // Mystery contact uses disguised name
  | 'bridges_identity'    // Identifier links alias to legal suspect profile
  | 'occurred_at'         // Record belongs to a specific timestamp
  | 'contradicts_alibi';  // Two records contradict claimed whereabouts

import type { EvidenceMediaFields, PinnedMessageEntry } from './evidence';

export interface CaseGraphNode extends EvidenceMediaFields {
  nodeId: string;
  type: GraphNodeType;
  label: string;
  subtitle?: string;
  sourceAppId?: string;
  recordRefId?: string;
  alternateRecordRefIds?: string[];
  /** This node deliberately uses a record carried over from an earlier level. */
  reusesEarlierRecord?: boolean;
  clueRefId?: string;
  isInitialDisguise?: boolean;
  metadata?: Record<string, string>;
  conversationId?: string;
  visibleAlias?: string;
  isExplicitConversationPin?: boolean;
  messages?: PinnedMessageEntry[];
  suspectId?: string;
  subjectSuspectId?: string; // Person attributed to this record; suspectId remains the unique pin key.
  unmasksToSuspectId?: string; // Target real suspect profile this alias resolves to (e.g. node_suspect_01)
  eventTime?: string;
  eventDate?: string;
  rawTimestamp?: string | number;
  direction?: 'incoming' | 'outgoing' | 'inflow' | 'outflow';
  sender?: string;
}

/** A string the player tied between two cards. What it proves is read from the graph, never stored. */
export interface BoardString {
  edgeId: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationship?: GraphEdgeType;
}

/** A true link in the level data. */
export interface CaseGraphEdge extends BoardString {
  /** The one question this link belongs to. */
  beatId: string;
  relationship: GraphEdgeType;
  explanationRoastHint?: string;
}

export interface CaseEvidence {
  evidenceId: string;
  beatId: string;
  strength: 'undeniable' | 'deniable';
  /** OR list. Each proof is an AND set of node ids that must sit in one group. */
  proofs: string[][];
  /** Once proven, this evidence reveals the real name of that suspect. */
  unmasksSuspectId?: string;
}

/** Two deniable items of one beat that are undeniable together. */
export interface CombinedEvidence {
  beatId: string;
  evidenceIds: [string, string];
}

export interface CaseKnowledgeGraph {
  nodes: CaseGraphNode[];
  edges: CaseGraphEdge[];
  evidence: CaseEvidence[];
  combinedEvidence?: CombinedEvidence[];
}
