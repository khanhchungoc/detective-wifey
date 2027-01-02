import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BoardString } from '../../shared/contracts/knowledge-graph';
import { loadCase } from '../case-runtime';
import { FailedPanel } from './components/interrogation/FailedPanel';
import { advanceScriptedConfrontation, countsAsMistake, createScriptedConfrontation } from './confrontationEngine';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from './corkboardState';
import { getStringId } from './evidenceEngine';
import type { TaggedEvidenceItem } from './types';

const level = loadCase('case_01');
const graph = level.knowledgeGraph!;
const beats = level.confrontationScript!.beats;
const lead = (index: number) => beats[index].choices.find(choice => choice.isLead)!;

type Pair = [string, string];
const ORDER_CALL: Pair = ['node_record_ecommerce_order', 'node_record_phone_call'];
const ONE_MONTH: Pair = ['node_record_gift_card', 'node_record_one_month'];
const CANCELLED: Pair = ['node_record_dev_cancel', 'node_record_wife_1855'];
const RECEIPT: Pair = ['node_record_booking', 'node_record_bank_receipt'];

/** Pins graph records through the real pin-to-card code. */
function pin(nodeId: string): TaggedEvidenceItem {
  const node = graph.nodes.find(item => item.nodeId === nodeId)!;
  // An order proves a phone link only when both cards print the number.
  const number = node.sourceAppId === 'ecommerce' || node.sourceAppId === 'phone' ? ' 0988886677' : '';
  const title = `${node.label}${number}`;
  return {
    suspectId: `tag_${nodeId}`, displayName: title, sourceApp: node.sourceAppId as TaggedEvidenceItem['sourceApp'],
    timestamp: 1, evidence: { caseId: 'case', recordId: node.recordRefId!, title, snippet: title },
  };
}

const chat = (threadId: string, name: string): TaggedEvidenceItem => ({
  suspectId: name, displayName: name, sourceApp: 'internet-messaging', timestamp: 1,
  conversationId: threadId, isExplicitConversationPin: true,
});
const THAO = chat('thread_009', 'Thảo PT California');
const ELECTRICIAN = chat('thread_004', 'Anh Tuấn Thợ Điện');

function board({ pinned = [], strings = [], others = [] }: {
  pinned?: Pair[]; strings?: Pair[]; others?: TaggedEvidenceItem[];
}) {
  const nodeIds = [...pinned, ...strings].flat();
  const pins = [...nodeIds.map(pin), ...others];
  const { placedNodes } = restoreCorkboardState(null, deriveNodesFromTaggedEvidence(graph, pins));
  const activeEdges: BoardString[] = strings.map(([sourceNodeId, targetNodeId]) => ({
    edgeId: getStringId(sourceNodeId, targetNodeId), sourceNodeId, targetNodeId, relationship: 'bridges_identity',
  }));
  const ctx = { caseConfig: level, knowledgeGraph: graph, activeEdges, placedNodes };
  const pick = (state: NonNullable<ReturnType<typeof createScriptedConfrontation>>, choiceId: string) =>
    advanceScriptedConfrontation(state, choiceId, ctx);
  const opened = createScriptedConfrontation({ ...ctx, accusedSuspectId: 'suspect_01' })!;
  return { pick, beat1: pick(opened, opened.choices[0].choiceId) };
}

/** Wins beats 1 and 2, then returns beat 3. */
function beat3(extra: Pair[]) {
  const { pick, beat1 } = board({ strings: [ORDER_CALL, ONE_MONTH, ...extra] });
  return { pick, beat: pick(pick(beat1, lead(0).choiceId), lead(1).choiceId) };
}

const ids = (state: { choices: { choiceId: string }[] }) => state.choices.map(choice => choice.choiceId);

describe('graded beat: cards per board state', () => {
  it('asks the unverified question with two weak cards when nothing is pinned for it', () => {
    const { beat1 } = board({});
    expect(ids(beat1)).toEqual(['choice_003', 'choice_014', 'choice_013']);
    expect(beat1.choices[0].wifeLine).toBe(lead(0).unverifiedWifeLine);
  });

  it('names the clues once a proof is pinned, even a proof that only a string completes', () => {
    const { beat1 } = board({ pinned: [ORDER_CALL] });
    expect(ids(beat1)).toEqual(['choice_003', 'choice_014', 'choice_013']);
    expect(beat1.choices[0]).toMatchObject({ wifeLine: lead(0).unlinkedWifeLine, wifeAudioId: 'choice_003_wife_unlinked' });
  });

  it('shows only the strong question once the beat is won', () => {
    const { beat1 } = board({ strings: [ORDER_CALL] });
    expect(ids(beat1)).toEqual(['choice_003']);
    expect(beat1.choices[0].wifeLine).toBe(lead(0).wifeLine);
  });

  it('asks about the denied clue with one weak card while only deniable evidence is proven', () => {
    const { beat } = beat3([CANCELLED]);
    const denied = lead(2).deniedReplies![0];
    expect(ids(beat)).toEqual(['choice_009', 'choice_018']);
    expect(beat.choices[0]).toMatchObject({
      wifeLine: denied.wifeLine, wifeAudioId: 'choice_009_wife_denied_evidence_meeting_cancelled',
    });
  });

  it('prefers the unlinked line over the denied one once an undeniable proof is pinned', () => {
    const { pick, beat1 } = board({ pinned: [RECEIPT], strings: [ORDER_CALL, ONE_MONTH, CANCELLED] });
    const beat = pick(pick(beat1, lead(0).choiceId), lead(1).choiceId);
    expect(beat.choices[0].wifeLine).toBe(lead(2).unlinkedWifeLine);
  });

  it('shows one red herring at most until won, in place of the shorter weak card', () => {
    const { beat1 } = board({ pinned: [ORDER_CALL], others: [THAO, ELECTRICIAN] });
    expect(ids(beat1)).toEqual(['choice_003', 'choice_004', 'choice_014']);
    const won = board({ strings: [ORDER_CALL], others: [THAO, ELECTRICIAN] }).beat1;
    expect(ids(won)).toEqual(['choice_003', 'choice_004', 'choice_005']);
  });

  it('never gives two cards on screen the same slot', () => {
    const states = [
      board({}).beat1,
      board({ others: [THAO] }).beat1,
      board({ others: [ELECTRICIAN] }).beat1,
      board({ strings: [ORDER_CALL], others: [THAO, ELECTRICIAN] }).beat1,
      (({ pick, beat1 }) => pick(beat1, 'choice_003'))(board({ strings: [ORDER_CALL] })),
      beat3([CANCELLED]).beat,
    ];
    for (const { choices } of states) {
      expect(new Set(choices.map(choice => choice.slot)).size).toBe(choices.length);
    }
  });
});

describe('graded beat: what a pick costs', () => {
  it('ends the run without losing a star when a proof is pinned but not linked', () => {
    const { pick, beat1 } = board({ pinned: [ORDER_CALL] });
    const missed = pick(beat1, 'choice_003');
    expect(countsAsMistake(missed)).toBe(false);
    expect(missed).toMatchObject({
      phase: 'failed', failureCause: 'unlinked',
      husbandMood: 'nervous', husbandLine: lead(0).unlinkedReply!.husbandLine,
      lastHusbandAudioId: 'choice_003_husband_unlinked',
    });
  });

  it('answers the denied question with the changed excuse, without losing a star', () => {
    const { pick, beat } = beat3([CANCELLED]);
    expect(pick(beat, 'choice_009')).toMatchObject({
      failureCause: 'unlinked', husbandMood: 'nervous',
      husbandLine: lead(2).deniedReplies![0].husbandLine,
    });
  });

  it('costs a star for a lead with no proof, and does not say the direction is right', () => {
    const { pick, beat1 } = board({});
    const failed = pick(beat1, 'choice_003');
    expect(failed).toMatchObject({ failureCause: 'no_proof', husbandMood: 'smug' });
    expect(failed.missingProof).toBeUndefined();
    expect(countsAsMistake(failed)).toBe(true);
  });

  it('costs a star for a weak question, also with a proof pinned', () => {
    const { pick, beat1 } = board({ pinned: [ORDER_CALL] });
    const failed = pick(beat1, 'choice_013');
    expect(failed).toMatchObject({ failureCause: 'red_herring' });
    expect(countsAsMistake(failed)).toBe(true);
  });

  it('shows only the way back after a free miss', () => {
    const html = renderToStaticMarkup(
      <FailedPanel isSafePractice={false} cause="unlinked" isDeckReady onBack={() => {}} />,
    );
    expect(html).toContain('Quay lại điều tra');
    expect(html).not.toContain('sao');
  });
});

describe('graded beat: Level 0 safe practice', () => {
  const level00 = loadCase('case_00');
  const context = { caseConfig: level00, knowledgeGraph: level00.knowledgeGraph!, activeEdges: [], placedNodes: [] };
  const beat1 = advanceScriptedConfrontation(
    createScriptedConfrontation({ ...context, accusedSuspectId: 'suspect_01' })!,
    'choice_l0_01', context);

  it('shows the lead with two weak cards', () => {
    expect(ids(beat1)).toEqual(['choice_l0_03', 'choice_l0_10', 'choice_l0_09']);
  });

  it.each(['choice_l0_03', 'choice_l0_09'])('never costs a star for %s', choiceId => {
    const failed = advanceScriptedConfrontation(beat1, choiceId, context);
    expect(failed).toMatchObject({ phase: 'failed', isSafePractice: true });
    expect(countsAsMistake(failed)).toBe(false);
  });

  it('does not claim a lost star', () => {
    const html = renderToStaticMarkup(
      <FailedPanel isSafePractice cause="no_proof" isDeckReady onBack={() => {}} />,
    );
    expect(html).toContain('không bị trừ sao');
    expect(html).not.toContain('khi thắng sẽ bị trừ sao');
  });
});

describe('graded beat data', () => {
  it.each(['case_00', 'case_01', 'case_02', 'case_03'])('%s: a graded beat has two weak cards and an unlinked reply', caseId => {
    for (const beat of loadCase(caseId).confrontationScript!.beats) {
      const graded = beat.choices.find(choice => choice.unlinkedWifeLine);
      expect(beat.choices.filter(choice => choice.isWeak), beat.beatId).toHaveLength(graded ? 2 : 0);
      if (graded) expect(graded.unlinkedReply, beat.beatId).toBeTruthy();
    }
  });
});
