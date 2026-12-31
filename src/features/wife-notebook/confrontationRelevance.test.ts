import { describe, expect, it } from 'vitest';
import type { AppId } from '../../shared/contracts/app-contracts';
import type { BoardString } from '../../shared/contracts/knowledge-graph';
import { loadCase } from '../case-runtime';
import { advanceScriptedConfrontation, createScriptedConfrontation } from './confrontationEngine';
import { isLeadChoice } from './confrontationRelevance';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from './corkboardState';
import type { TaggedEvidenceItem } from './types';

const LEVELS = ['case_00', 'case_01', 'case_03'].map(caseId => {
  const caseConfig = loadCase(caseId);
  return { caseId, caseConfig, graph: caseConfig.knowledgeGraph! };
});
const [LEVEL_0, LEVEL_1, LEVEL_2] = LEVELS;
type Level = (typeof LEVELS)[number];

/** A pinned record, saved without a suspect: the bank app does not store who a payment is about. */
function pin(sourceApp: AppId, recordId: string, title: string): TaggedEvidenceItem {
  return {
    suspectId: `tag_${recordId}`, displayName: title, sourceApp, timestamp: 1,
    evidence: { caseId: 'case', recordId, title, snippet: title },
  };
}

const chat = (threadId: string, name: string): TaggedEvidenceItem => ({
  suspectId: name, displayName: name, sourceApp: 'internet-messaging', timestamp: 1,
  conversationId: threadId, isExplicitConversationPin: true,
});

/** One link per question: the one that joins the first proof of its undeniable evidence. */
const provingEdgeIds = ({ graph }: Level) => graph.evidence
  .filter(item => item.strength === 'undeniable')
  .map(({ beatId, proofs: [[a, b]] }) => graph.edges.find(edge => edge.beatId === beatId &&
    [edge.sourceNodeId, edge.targetNodeId].sort().join() === [a, b].sort().join())!.edgeId);

/** Pins both cards of each link through the real pin-to-card code, then ties the strings. */
function solvedBoard({ graph }: Level, edgeIds: string[]) {
  const edges = edgeIds.map(id => ({ ...graph.edges.find(edge => edge.edgeId === id)! }));
  const nodeIds = new Set(edges.flatMap(edge => [edge.sourceNodeId, edge.targetNodeId]));
  const pins = graph.nodes.filter(node => nodeIds.has(node.nodeId))
    .map(node => pin(node.sourceAppId as AppId, node.recordRefId!,
      // An order proves a phone link only when its card prints the number.
      node.sourceAppId === 'ecommerce' || node.sourceAppId === 'phone' ? `${node.label} 0988886677` : node.label));
  return { pins, edges };
}

function start(level: Level, pins: TaggedEvidenceItem[], edges: BoardString[] = [], accusedSuspectId = 'suspect_01') {
  const { placedNodes } = restoreCorkboardState(null, deriveNodesFromTaggedEvidence(level.graph, pins));
  const ctx = { caseConfig: level.caseConfig, knowledgeGraph: level.graph, activeEdges: edges, placedNodes };
  const session = createScriptedConfrontation({ ...ctx, accusedSuspectId, currentStrikes: 5 })!;
  const pick = (state: typeof session, choiceId: string) => advanceScriptedConfrontation(state, choiceId, ctx);
  return { pick, beat: pick(session, session.choices[0].choiceId) };
}

const ids = (state: { choices: { choiceId: string }[] }) => state.choices.map(choice => choice.choiceId);

describe('questions follow the evidence on the board', () => {
  it.each(LEVELS)('$caseId: with only the right cards, every beat asks one question and the run wins', (level) => {
    const { pins, edges } = solvedBoard(level, provingEdgeIds(level));
    const { beat, pick } = start(level, pins, edges);
    let state = beat;
    for (const { choices, topic } of level.caseConfig.confrontationScript!.beats) {
      expect(ids(state)).toEqual(choices.filter(isLeadChoice).map(choice => choice.choiceId));
      expect(state.topic).toBe(topic);
      state = pick(state, state.choices[0].choiceId);
    }
    expect(state.phase).toBe('ending');
  });

  it('shows a red herring only while its evidence is pinned', () => {
    const khoa = chat('thread_003', 'Khoa BE');
    const thao = chat('thread_009', 'Thảo PT California');
    expect(ids(start(LEVEL_1, [khoa, thao]).beat)).toEqual(['choice_003', 'choice_005']);

    const withoutThao = start(LEVEL_1, [khoa]);
    expect(ids(withoutThao.beat)).toEqual(['choice_003']);
    expect(withoutThao.pick(withoutThao.beat, 'choice_005')).toBe(withoutThao.beat);
  });

  it('asks the weak question when the cards are pinned but not linked', () => {
    const { pins } = solvedBoard(LEVEL_1, ['edge_order_phone']);
    const { beat, pick } = start(LEVEL_1, pins);
    expect(beat.choices).toMatchObject([{ choiceId: 'choice_003', wifeAudioId: 'choice_003_wife_unverified' }]);
    expect(pick(beat, 'choice_003')).toMatchObject({ phase: 'failed', failureCause: 'missing_link', newStrikesRemaining: 4 });
  });

  it('brings the accused person’s own question forward when the beat has nothing else to ask', () => {
    const { beat, pick } = start(LEVEL_1, [chat('thread_008', 'Bé Ngọc KTX')], [], 'suspect_03');
    expect(ids(beat)).toEqual(['choice_008']);
    expect(beat.topic).toBeNull();
    expect(pick(beat, 'choice_008')).toMatchObject({
      phase: 'failed', failureCause: 'wrong_suspect',
      lastWifeAudioId: 'choice_008_wife', lastHusbandAudioId: 'choice_008_husband_false',
    });
  });

  it('keeps the weak lead, without its heading, when no card matches any question', () => {
    const { beat } = start(LEVEL_1, [chat('thread_006', 'Tuấn Chó')], [], 'thread_006');
    expect(beat.choices).toMatchObject([{ choiceId: 'choice_003', wifeAudioId: 'choice_003_wife_unverified' }]);
    expect(beat.topic).toBeNull();
  });

  it('keeps asking the main question late in a good run, even when only red herrings are pinned for other beats', () => {
    const { pins, edges } = solvedBoard(LEVEL_2, ['edge_l3_sg1_mask', 'edge_l3_sg2_subaccount', 'edge_l3_sg3_gift']);
    const { beat, pick } = start(LEVEL_2, [...pins, chat('thread_l3_laptop', 'Trang Bịp')], edges);
    const last = ['l3_choice_003', 'l3_choice_006', 'l3_choice_009'].reduce(pick, beat);
    expect(last.choices).toMatchObject([{ choiceId: 'l3_choice_011', wifeAudioId: 'l3_choice_011_wife_unverified' }]);
  });

  it('matches a red herring by any record listed for it', () => {
    const number = chat('thread_l3_oanh', '0909 888 999');
    const beat1 = start(LEVEL_2, [number, pin('banking', 'tx_l3_hong', 'NGOC BICH HONG')]).beat;
    expect(ids(beat1)).toEqual(['l3_choice_003', 'l3_choice_004']);
    expect(ids(start(LEVEL_2, [number, pin('email', 'email_l3_02', 'Voucher')]).beat)).toEqual(['l3_choice_003', 'l3_choice_004']);
    // Level 0 fails a wrong accusation at the opening, on the herring about that person.
    expect(start(LEVEL_0, [chat('thread_l0_003', 'Chị Hằng In Ấn')], [], 'suspect_02').beat)
      .toMatchObject({ phase: 'failed', lastHusbandAudioId: 'choice_l0_04_husband_false' });
  });
});

describe('level data for relevant questions', () => {
  it('lists every bank payment of a red-herring suspect in the question about them', () => {
    const { transactions } = LEVEL_2.caseConfig.appsData.banking as { transactions: { id: string; suspectId?: string }[] };
    const choices = LEVEL_2.caseConfig.confrontationScript!.beats.flatMap(beat => beat.choices);
    for (const { id, suspectId } of transactions.filter(tx => tx.suspectId && tx.suspectId !== 'suspect_01')) {
      expect(choices.find(choice => choice.aboutSuspectId === suspectId)?.evidenceRefIds, id).toContain(id);
    }
  });

  it.each(LEVELS)('$caseId: every red herring names its evidence, and every id exists', ({ caseConfig }) => {
    const suspectIds = caseConfig.suspectPool.map(suspect => suspect.suspectId);
    const appsData = JSON.stringify(caseConfig.appsData);
    for (const choice of caseConfig.confrontationScript!.beats.flatMap(beat => beat.choices)) {
      const refs = choice.evidenceRefIds ?? [];
      if (!isLeadChoice(choice)) expect(choice.aboutSuspectId ?? refs[0], choice.choiceId).toBeTruthy();
      if (choice.aboutSuspectId) expect(suspectIds).toContain(choice.aboutSuspectId);
      for (const ref of refs) expect(appsData, `${choice.choiceId}: ${ref}`).toContain(`"${ref}"`);
    }
  });
});
