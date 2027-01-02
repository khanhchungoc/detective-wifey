import { describe, expect, it } from 'vitest';
import { loadCase, validateCaseConfig } from '../../../../features/case-runtime/caseRuntime';
import { resolveBeatChoicePresentation } from '../../../../features/wife-notebook/confrontationEngine';
import { getVisibleBeatChoices } from '../../../../features/wife-notebook/confrontationRelevance';
import { deriveNodesFromTaggedEvidence } from '../../../../features/wife-notebook/corkboardState';
import { createEdgeBetweenNodes, evaluateBoard } from '../../../../features/wife-notebook/evidenceEngine';
import type { TaggedEvidenceItem } from '../../../../features/wife-notebook/types';
import type { BoardString } from '../../../../shared/contracts/knowledge-graph';

const level = loadCase('case_02');
const graph = level.knowledgeGraph!;
const script = level.confrontationScript!;

/**
 * A pinned card as the app creates it: `app|recordId` or, for a chat line, `app|conversationId|messageId`.
 * Phone cards and the shop message print the number; an order-to-phone string needs it on both.
 */
function pin(ref: string, index: number): TaggedEvidenceItem {
  const [sourceApp, first, message] = ref.split('|');
  return {
    suspectId: `pin_${index}`,
    displayName: first,
    sourceApp,
    timestamp: index,
    ...(message
      ? { conversationId: first, messages: [{ recordId: message, text: message }] }
      : { evidence: { kind: 'record', recordId: first, title: first, snippet: sourceApp === 'phone' || ref === SHOP ? '0377 482 916' : '' } }),
  } as TaggedEvidenceItem;
}

/** Pins the given records, joins every pair of cards with a string and returns the board. */
function board(...refs: string[]) {
  const cards = deriveNodesFromTaggedEvidence(graph, refs.map(pin)).map((node) => ({ ...node, x: 0, y: 0 }));
  let strings: BoardString[] = [];
  cards.forEach((a, i) => cards.slice(i + 1).forEach((b) => {
    const { newEdge } = createEdgeBetweenNodes(graph, strings, a.nodeId, b.nodeId, cards);
    if (newEdge) strings = [...strings, newEdge];
  }));
  return { cards, strings, result: evaluateBoard(graph, strings, cards) };
}

const chat = (message: string) => `internet-messaging|thread_l2_lua|${message}`;
const CARD = 'internet-messaging|thread_l2_mai|msg_l2_mai_04';
const GROUP = 'internet-messaging|thread_l2_gocpho|msg_l2_gocpho_03';
const SMS = 'messages|thread_l0_001|msg_l2_sms_vy_02';
const SHOP = 'ecommerce|chat:shopchat_l2_flower:message:shopmsg_l2_004';
const JAM = 'internet-messaging|thread_005|msg_l2_wife_08';
const STILL_JAM = 'internet-messaging|thread_005|msg_l2_wife_10';
const TRIP = 'ride-hailing|trip_l2_03';
const TRIP_HOME = 'ride-hailing|trip_l2_04';
const BILL = 'banking|tx_l2_hotpot';

const UNDENIABLE: Array<[string, string[]]> = [
  ['l2_beat_001', [chat('msg_l2_lua_01'), CARD]],
  ['l2_beat_001', ['phone|contact_l2_001', CARD]],
  ['l2_beat_001', ['phone|call_l2_02', CARD]],
  ['l2_beat_002', [SMS, chat('msg_l2_lua_07')]],
  ['l2_beat_002', ['ecommerce|order_l2_flower_roses', chat('msg_l2_lua_06')]],
  ['l2_beat_003', [TRIP, GROUP]],
  ['l2_beat_003', [BILL, GROUP]],
  ['l2_beat_003', [STILL_JAM, TRIP_HOME]],
  ['l2_beat_003', [JAM, TRIP_HOME]],
  ['l2_beat_003', [STILL_JAM, 'ride-hailing|notif-trip_l2_04']],
];

const DENIABLE: Array<[string, string, string[]]> = [
  ['l2_beat_001', 'evidence_l2_identity_shop', [chat('msg_l2_lua_01'), SHOP]],
  ['l2_beat_001', 'evidence_l2_identity_shop', ['phone|contact_l2_001', SHOP]],
  ['l2_beat_002', 'evidence_l2_two_orders', ['ecommerce|order_l2_flower_wife', 'ecommerce|order_l2_flower_roses']],
  ['l2_beat_003', 'evidence_l2_jam', [JAM, TRIP]],
  ['l2_beat_003', 'evidence_l2_jam', [JAM, BILL]],
  ['l2_beat_003', 'evidence_l2_jam', [STILL_JAM, BILL]],
  ['l2_beat_003', 'evidence_l2_jam', [TRIP, BILL]],
];

const lead = (beatId: string) => script.beats.find((beat) => beat.beatId === beatId)!.choices.find((choice) => choice.isLead)!;

describe('Level 2 (case_02 - Bó hoa thứ hai)', () => {
  it('loads with 4 strikes, 8 open apps and one chat lock', () => {
    expect(validateCaseConfig(level).isValid).toBe(true);
    expect(level.allowedStrikes).toBe(4);
    expect(level.activeAppIds.filter((id) => !level.grayedOutAppIds?.includes(id))).toHaveLength(8);
    expect(level.lockChallenges).toHaveLength(1);
  });

  it.each(UNDENIABLE)('%s is won by %j', (beatId, refs) => {
    const { cards, strings, result } = board(...refs);
    expect(result.wonBeats.get(beatId)).toBe('undeniable');
    const answer = resolveBeatChoicePresentation(lead(beatId), beatId, { knowledgeGraph: graph, activeEdges: strings, placedNodes: cards });
    expect(answer.reply).toEqual(lead(beatId).onTrue);
  });

  it.each(DENIABLE)('%s: %s gets its own excuse', (beatId, evidenceId, refs) => {
    const { cards, strings, result } = board(...refs);
    expect(result.wonBeats.has(beatId)).toBe(false);
    const answer = resolveBeatChoicePresentation(lead(beatId), beatId, { knowledgeGraph: graph, activeEdges: strings, placedNodes: cards });
    expect(answer.matched).toBe(false);
    expect(answer.reply.husbandLine).toBe(lead(beatId).deniedReplies!.find((reply) => reply.evidenceId === evidenceId)!.husbandLine);
  });

  it.each(UNDENIABLE)('%s: %j pinned but not linked is a free miss', (beatId, refs) => {
    const { cards } = board(...refs);
    const answer = resolveBeatChoicePresentation(lead(beatId), beatId, { knowledgeGraph: graph, activeEdges: [], placedNodes: cards });
    expect(answer).toMatchObject({ isFree: true, wifeLine: lead(beatId).unlinkedWifeLine });
  });

  it('shows the lead with distinct card slots, and asks the denied question about a proven deniable clue', () => {
    for (const [beatId, refs] of [...UNDENIABLE, ...DENIABLE.map(([id, , cardRefs]) => [id, cardRefs] as const)]) {
      const { cards, strings } = board(...refs);
      for (const activeEdges of [[], strings]) {
        const index = script.beats.findIndex((beat) => beat.beatId === beatId);
        const shown = getVisibleBeatChoices(script, index, { caseConfig: level, knowledgeGraph: graph, activeEdges, placedNodes: cards });
        expect(shown[0].isLead).toBe(true);
        expect(new Set(shown.map((choice) => choice.slot)).size).toBe(shown.length);
      }
    }
    for (const [beatId, evidenceId, refs] of DENIABLE) {
      const { cards, strings } = board(...refs);
      const answer = resolveBeatChoicePresentation(lead(beatId), beatId, { knowledgeGraph: graph, activeEdges: strings, placedNodes: cards });
      expect(answer).toMatchObject({ isFree: true, wifeLine: lead(beatId).deniedReplies!.find((reply) => reply.evidenceId === evidenceId)!.wifeLine });
    }
  });

  it('needs the hidden chat for question 2 only', () => {
    const open = new Set(UNDENIABLE.filter(([, refs]) => !refs.some((ref) => ref.includes('thread_l2_lua'))).map(([beatId]) => beatId));
    expect([...open].sort()).toEqual(['l2_beat_001', 'l2_beat_003']);
  });

  it('never names the disguised number in the open group chat', () => {
    const zola = level.appsData['internet-messaging'] as { threads: Array<{ messages: Array<{ id: string; senderName?: string; senderContactId?: string }> }>; contacts: Array<{ id: string; name: string }> };
    const boast = zola.threads.flatMap((thread) => thread.messages).find((message) => message.id === 'msg_l2_gocpho_03');
    expect(zola.contacts.find((contact) => contact.id === boast?.senderContactId)?.name).toBe('Vy Góc Phố - Đừng Nghe');
    expect(JSON.stringify([zola.threads, zola.contacts])).not.toContain('Lừa Đảo - Đừng Nghe');
  });

  it('names Vy as the culprit and keeps Hương as a decoy only', () => {
    expect(level.culprit?.name).toBe('Lê Ngọc Vy');
    expect(level.narrativeDate).toBe('2027-03-08');
    const decoy = script.beats[2].choices.find((choice) => choice.choiceId === 'l2_choice_008')!;
    expect(decoy).toMatchObject({ aboutSuspectId: 'suspect_02' });
    expect(decoy.isLead).toBeUndefined();
  });

  it('wins nothing with evidence carried from earlier levels', () => {
    const { result } = board(
      'phone|contact_011', 'ecommerce|order_005', 'banking|tx_003',
      'internet-messaging|thread_005|msg_005_0079', 'internet-messaging|thread_012|msg_012_0001',
    );
    expect(result.wonBeats.size).toBe(0);
  });

  it('keeps the PIN clue in the flower shop chat and the search tip in the browser history', () => {
    const shop = level.appsData.ecommerce as { chats: Array<{ messages: Array<{ text: string }> }> };
    expect(shop.chats.flatMap((item) => item.messages).some((message) => message.text.includes('12/09'))).toBe(true);
    expect(level.lockChallenges[0]).toMatchObject({ expectedAnswer: '1209', clueSourceApp: 'ecommerce' });
    expect(JSON.stringify(level.appsData['web-browser'])).toContain('vào ô tìm kiếm để mở lại trò chuyện đã ẩn');
    expect(level.wifeHint).toMatchObject({ text: "Lão giấu chat rồi. Mã 4 số, ngày với tháng. Ngày nào mà 'vẫn là của mình' thế nhỉ?", afterStrikesLost: 2, lockChallengeId: level.lockChallenges[0].challengeId });
  });
});
