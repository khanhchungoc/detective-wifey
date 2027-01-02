/**
 * Canonical Declarative Case & Content Schema Definitions (US-001)
 * Single Source of Truth for game cases, suspect pools, lock puzzles, and device telemetry.
 */

export type VerdictType = 'innocent' | 'cheating' | 'sugar_relationship';

export interface GroundTruth {
  verdict: VerdictType;
  culpritSuspectId: string;
  narrativeRoast: string;
  overJealousRoast?: string;
  /** Optional custom detective title shown on victory (e.g. "Cục Thuế tại gia"). */
  wifeTitle?: string;
}

export interface Suspect {
  suspectId: string;
  displayName: string;
  avatarUrl?: string;
  initialDiscoveredApp: string;
}

/** One required clue, in hint order. Which app holds it comes from its graph node. */
export interface SixthSenseClue {
  nodeId: string;
  line: string;
}

/** Hint use of one level, saved with the play session. */
export interface SixthSenseState {
  used: number;
  cooldownUntil: number;
  /** The last clue hinted as new: it marks the app icon. */
  targetNodeId?: string;
  /** Every clue hinted so far, oldest first. Saves older than this have only `targetNodeId`. */
  history?: string[];
  solved?: boolean;
}

export interface LockChallenge {
  challengeId: string;
  targetType: 'app' | 'album' | 'chat' | 'vault' | 'account';
  targetId: string;
  lockType: 'numeric_pin' | 'security_question';
  expectedAnswer: string;
  clueSourceApp: string;
  promptQuestion?: string;
}

export interface DeviceMetadata {
  narrativeTime: string;
  batteryPercent: string;
  carrierTag: string;
  pwaThemeColor: string;
}

export interface NotificationToast {
  toastId: string;
  sourceAppId: string;
  senderTitle: string;
  snippetBody: string;
  /** Conversation the lock screen card opens: a thread id, or a shop chat id for ecommerce. */
  targetThreadId?: string;
  triggerDelaySeconds?: number;
  clueRefId?: string;
}

export interface LevelMetadata {
  caseId: string;
  husbandId: string;
  levelNumber: 0 | 1 | 2 | 3;
  levelTitle: string;
  storySnippet: string;
  thumbnailAsset?: string;
  allowedStrikes: number;
  unlockRequirementLevel: number;
  /** Apps the player can open, shown on the level file. */
  activeAppCount?: number;
  /** Listed in the selector but has no bundled data yet; cannot be started. */
  comingSoon?: boolean;
}

export type ConfrontationMood = 'confident' | 'smug' | 'nervous' | 'broken';
export type ConfrontationSlot = 'up' | 'right' | 'down' | 'left';

export interface ConfrontationReply<M extends ConfrontationMood = ConfrontationMood> {
  husbandLine: string;
  husbandMood: M;
}

export interface ConfrontationOpeningChoice extends ConfrontationReply<'confident'> {
  choiceId: string;
  slot: 'left' | 'right';
  wifeLine: string;
}

interface ConfrontationChoiceBase {
  choiceId: string;
  slot: ConfrontationSlot;
  wifeLine: string;
  /** Short neutral question printed on the choice card. The full wifeLine is still spoken once picked. */
  cardLabel?: string;
  /** The choice shows when this suspect is on the board. Every red herring needs this or evidenceRefIds. */
  aboutSuspectId?: string;
  /** Record or chat ids that also make the choice relevant. Leads add the cards of their links by themselves. */
  evidenceRefIds?: string[];
  onFalse: ConfrontationReply<'smug'>;
}

/** Lead: the beat's one real question, won by the beat's evidence. Red herring: no isLead, always onFalse. */
export type ConfrontationBeatChoice =
  | (ConfrontationChoiceBase & {
      isLead: true;
      /** Asked instead of wifeLine when the beat is won by combined evidence only. */
      combinedWifeLine?: string;
      /** Weaker question asked while the beat is not won, avoiding spoilers. */
      unverifiedWifeLine?: string;
      /**
       * Names the clues found but not how they connect. Its presence makes the beat "graded": up to 3 cards with
       * weak questions, and no strike while the board already holds a proof.
       */
      unlinkedWifeLine?: string;
      onTrue: ConfrontationReply<'nervous' | 'broken'>;
      /** The first entry whose deniable evidence is proven replaces onFalse. */
      deniedReplies?: ConfrontationDeniedReply[];
      /** Replaces onFalse when the cards of a proof are pinned but no string proves them. */
      unlinkedReply?: ConfrontationReply<'smug' | 'nervous'>;
      /** Replaces the question and confession of a won beat when the board also carries this link. */
      bonusReply?: ConfrontationReply<'nervous' | 'broken'> & { edgeId: string; wifeLine: string };
      isWeak?: never;
    })
  | (ConfrontationChoiceBase & {
      isLead?: never;
      /** Filler question of a graded beat. Never relevant by itself and never borrowed into another beat. */
      isWeak?: boolean;
      combinedWifeLine?: never;
      unverifiedWifeLine?: never;
      unlinkedWifeLine?: never;
      onTrue?: never;
      deniedReplies?: never;
      unlinkedReply?: never;
      bonusReply?: never;
    });

export interface ConfrontationDeniedReply extends ConfrontationReply<'smug'> {
  evidenceId: string;
  /** Graded beats: asked when this is proven and no undeniable proof is pinned. */
  wifeLine?: string;
}

export interface ConfrontationBeat {
  beatId: string;
  topic: string;
  /** The fact still to prove, shown after a `missing_link` fail. Never names where to look or an answer not yet revealed. */
  missingProof?: string;
  choices: ConfrontationBeatChoice[];
}

export interface ConfrontationEndingChoice extends ConfrontationReply {
  choiceId: string;
  slot: ConfrontationSlot;
  wifeLine: string;
  /** Short decision printed on the card. The full wifeLine is spoken once picked. */
  cardLabel?: string;
  /** Author-set outcome; choice IDs are generic, so the UI cannot infer it from the ID. */
  outcome: 'divorce' | 'forgive';
}

/** The only card of a wrong accusation that no red herring is about. */
export interface ConfrontationWrongSuspectChoice extends ConfrontationReply<'smug'> {
  choiceId: string;
  slot: ConfrontationSlot;
  wifeLine: string;
}

/** Beat 1 = opening; beats 2..N follow in order; the last lead's onTrue (broken) unlocks the ending. */
export interface ConfrontationScript {
  opening: ConfrontationOpeningChoice[];
  /** When set, a wrong accusation fails at the opening with one card. */
  wrongSuspect?: ConfrontationWrongSuspectChoice;
  beats: ConfrontationBeat[];
  ending: ConfrontationEndingChoice[];
}

export interface EpilogueNotification {
  sourceAppId: string;
  senderTitle: string;
  snippetBody: string;
}


/* ---------- Master data (per husband universe, shared by all levels) ---------- */

/** Phone owner identity. The only place the husband's names live. */
export interface HusbandMaster {
  husbandId: string;
  caseCode: string;
  /** Story calendar year; ages are derived as storyYear - birthYear. */
  storyYear: number;
  shortName: string;
  nickname: string;
  fullName: string;
  /** Uppercase without diacritics, as printed by banks. */
  fullNameAscii: string;
  handle: string;
  initials: string;
  birthYear: number;
  occupation: string;
  phone: string;
  homeAddress: string;
  wifePersonId: string;
  teaserQuote: string;
  personaTraits: string[];
}

/** Author-only classification. Never projected to apps (would spoil the answer). */
export type PersonRole = 'wife' | 'family' | 'friend' | 'colleague' | 'suspect' | 'service' | 'other';

export interface Person {
  personId: string;
  legalName: string;
  shortName?: string;
  gender: 'male' | 'female' | 'unknown';
  birthYear?: number;
  role: PersonRole;
  orgId?: string;
  occupation?: string;
  phones?: string[];
  /** Dossier anchor lines (used for the wife profile). */
  anchors?: string[];
  /** Index in the shared contact avatar sprite sheet. */
  avatarIndex?: number;
}

export interface Org {
  orgId: string;
  name: string;
  /** Registered name when it differs from the display name (shown in bank statements as upper-case ASCII). */
  legalName?: string;
  kind: 'company' | 'shop' | 'venue' | 'bank' | 'service' | 'other';
  address?: string;
}

/** How the husband saved a person or org in his phone in ONE level (the disguise layer). */
export interface LevelContact {
  contactId: string;
  personId?: string;
  orgId?: string;
  savedName: string;
  phone?: string;
  /** Overrides the person's avatar, e.g. a disguised contact with a landscape photo. `null` shows only the initial. */
  avatarIndex?: number | null;
}

export interface CaseMaster {
  husband: HusbandMaster;
  people: Person[];
  orgs: Org[];
}

export interface CaseBriefingBeatConfig {
  beatId: string;
  speakerRole: 'husband' | 'wife';
  speaker?: string;
  locationTime: string;
  mood: ConfrontationMood;
  line: string;
}

export interface CaseBriefingConfig {
  hookQuestion?: string;
  statedAlibi: string;
  suspicionHook: string;
  introBeats: CaseBriefingBeatConfig[];
}

export interface CaseConfig {
  caseId: string;
  husbandId: string;
  /** Phone owner identity, resolved from master data. The only source of the husband's names. */
  husband: HusbandMaster;
  levelNumber: 0 | 1 | 2 | 3;
  /** Story calendar date (YYYY-MM-DD) used for lockscreen and OS narrative clocks. */
  narrativeDate?: string;
  briefing?: CaseBriefingConfig;
  allowedStrikes: number;
  groundTruth: GroundTruth;
  suspectPool: Suspect[];
  /** The culprit's real name and photo slot, shown only on the winning screen. */
  culprit?: { name: string; avatarIndex?: number };
  lockChallenges: LockChallenge[];
  deviceMetadata: DeviceMetadata;
  activeAppIds: string[];
  grayedOutAppIds?: string[];
  appsData: Record<string, unknown>;
  notifications?: NotificationToast[];
  /** Notification shown once after the confrontation ending (hook into the next level). */
  epilogueNotification?: EpilogueNotification;
  /** A note from the wife on the board once mistakes pile up and this lock is still closed. */
  wifeHint?: { lockChallengeId: string; afterStrikesLost: number; text: string };
  sixthSense?: SixthSenseClue[];
  knowledgeGraph?: import('./knowledge-graph').CaseKnowledgeGraph;
  confrontationScript?: ConfrontationScript;
}

export type {
  GraphNodeType,
  GraphEdgeType,
  CaseGraphNode,
  CaseGraphEdge,
  BoardString,
  CaseEvidence,
  CombinedEvidence,
  CaseKnowledgeGraph,
} from './knowledge-graph';

