/** Rules of "Giác quan thứ 6": which clue to hint next, and what a hint costs. */
import type { CaseConfig, SixthSenseState } from '../../shared/contracts/case-schema';
import type { CaseGraphNode } from '../../shared/contracts/knowledge-graph';

export const MAX_USES = 3;
export const COOLDOWN_MS = 30_000;
export const DONE_LINE = 'Đủ manh mối rồi. Chỉ cần kết nối được với nhau nữa thôi.';
export const MISSING_LINE = 'Chưa có gợi ý.';
export const ALL_HINTED_LINE = 'Đã gợi ý hết. Ghim các manh mối đã chỉ ra trước đã.';
export const NEW_SIXTH_SENSE: SixthSenseState = { used: 0, cooldownUntil: 0 };

export interface PinnedTag {
  sourceApp: string;
  conversationId?: string;
  evidence?: { recordId?: string };
  messages?: readonly { recordId: string }[];
}

export type HintCase = Pick<CaseConfig, 'sixthSense' | 'knowledgeGraph'>;

export type Hint =
  | { kind: 'clue'; nodeId: string; appId: string; line: string }
  | { kind: 'done' }
  /** Nothing new to say, but a hinted clue is still not pinned. */
  | { kind: 'hinted' }
  | { kind: 'missing' };

/** Same rule as the board: a card stands for its record, its conversation and each pinned message. */
function isPinned(node: CaseGraphNode, tags: readonly PinnedTag[]): boolean {
  const refs = new Set([node.recordRefId, ...(node.alternateRecordRefIds ?? [])]);
  return tags.some(tag => tag.sourceApp === node.sourceAppId &&
    [tag.conversationId, tag.evidence?.recordId, ...(tag.messages ?? []).map(m => m.recordId)]
      .some(id => id !== undefined && refs.has(id)));
}

/** Clues hinted so far, oldest first. */
const hintedIds = (state: SixthSenseState): readonly string[] =>
  state.history ?? (state.targetNodeId ? [state.targetNodeId] : []);

/** The first listed clue that is not skipped, not pinned and whose question has no complete undeniable proof yet. */
export function nextHint({ sixthSense, knowledgeGraph }: HintCase, tags: readonly PinnedTag[], skip: readonly string[] = []): Hint {
  if (!sixthSense?.length || !knowledgeGraph) return { kind: 'missing' };
  const pinned = new Set(knowledgeGraph.nodes.filter(node => isPinned(node, tags)).map(node => node.nodeId));
  const strong = knowledgeGraph.evidence.filter(item => item.strength === 'undeniable');
  const covered = new Set(strong
    .filter(item => item.proofs.some(proof => proof.every(id => pinned.has(id))))
    .map(item => item.beatId));
  let skipped = false;
  for (const { nodeId, line } of sixthSense) {
    const node = knowledgeGraph.nodes.find(item => item.nodeId === nodeId);
    if (!node?.sourceAppId) return { kind: 'missing' };
    if (pinned.has(nodeId)) continue;
    const beats = strong.filter(item => item.proofs.some(proof => proof.includes(nodeId))).map(item => item.beatId);
    if (beats.length && beats.every(beat => covered.has(beat))) continue;
    if (skip.includes(nodeId)) { skipped = true; continue; }
    return { kind: 'clue', nodeId, appId: node.sourceAppId, line };
  }
  return { kind: skipped ? 'hinted' : 'done' };
}

/** Every hint given so far, oldest first. Each can be read again for free. */
export function hintHistory({ sixthSense, knowledgeGraph }: HintCase, tags: readonly PinnedTag[], state: SixthSenseState) {
  return hintedIds(state).flatMap(nodeId => {
    const node = knowledgeGraph?.nodes.find(item => item.nodeId === nodeId);
    const line = sixthSense?.find(clue => clue.nodeId === nodeId)?.line;
    if (!node?.sourceAppId || !line) return [];
    return [{ kind: 'clue' as const, nodeId, appId: node.sourceAppId, line, pinned: isPinned(node, tags) }];
  });
}

/** The last hinted clue while it is still not pinned. */
export function openHint({ sixthSense, knowledgeGraph }: HintCase, tags: readonly PinnedTag[], state: SixthSenseState): Extract<Hint, { kind: 'clue' }> | null {
  const node = knowledgeGraph?.nodes.find(item => item.nodeId === state.targetNodeId);
  const line = sixthSense?.find(clue => clue.nodeId === state.targetNodeId)?.line;
  if (!node?.sourceAppId || !line || isPinned(node, tags)) return null;
  return { kind: 'clue', nodeId: node.nodeId, appId: node.sourceAppId, line };
}

export const hintedAppId = (config: HintCase, tags: readonly PinnedTag[], state: SixthSenseState) =>
  state.solved ? undefined : openHint(config, tags, state)?.appId;

export type Press =
  | { kind: 'none' }
  /** Hints were already given: show the list of them. */
  | { kind: 'list' }
  /** `spend` is set only for a new hint. Everything else costs nothing. */
  | { kind: 'show'; hint: Hint; spend?: string };

const canSpend = (state: SixthSenseState, now: number, free: boolean) =>
  now >= state.cooldownUntil && (free || state.used < MAX_USES);

/** The eye button. */
export function pressSixthSense(config: HintCase, tags: readonly PinnedTag[], state: SixthSenseState, now: number, free: boolean): Press {
  if (state.solved) return { kind: 'none' };
  if (hintedIds(state).length) return { kind: 'list' };
  const hint = nextHint(config, tags);
  if (hint.kind !== 'clue') return { kind: 'show', hint };
  if (!canSpend(state, now, free)) return { kind: 'none' };
  return { kind: 'show', hint, spend: hint.nodeId };
}

/** "Hỏi thêm" in the list: the next clue not hinted yet, and whether it can be asked for now. */
export function moreHint(config: HintCase, tags: readonly PinnedTag[], state: SixthSenseState, now: number) {
  const hint = nextHint(config, tags, hintedIds(state));
  return { hint, ready: !state.solved && hint.kind === 'clue' && canSpend(state, now, false) };
}

export const spendSixthSense = (state: SixthSenseState, targetNodeId: string, now: number, free: boolean): SixthSenseState => ({
  ...state,
  used: state.used + (free ? 0 : 1),
  cooldownUntil: now + COOLDOWN_MS,
  targetNodeId,
  history: [...hintedIds(state).filter(id => id !== targetNodeId), targetNodeId],
});
