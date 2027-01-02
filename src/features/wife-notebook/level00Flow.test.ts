import { normalizeTaggedSuspects, type TaggedSuspect } from '../investigation/tagSuspect';
import { describe, expect, it } from 'vitest';
import { loadCase } from '../case-runtime';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from './corkboardState';
import { createEdgeBetweenNodes, evaluateUnmaskedSuspects, getStringLinks } from './evidenceEngine';
import { getSuspectsOnBoard } from './confrontationSuspects';
import {
  advanceScriptedConfrontation,
  createScriptedConfrontation,
} from './confrontationEngine';
import { calculateConfrontationPreflight } from './confrontationScoring';
import type { TaggedEvidenceItem } from './types';

describe('Level 0 suggested clues & confrontation flow', () => {
  const case00 = loadCase('case_00');
  const kg = case00.knowledgeGraph!;

  it.each([
    {
      label: 'msg_l0_001_03 + contact_l0_001',
      zolaRecordId: 'msg_l0_001_03',
      phoneRecordId: 'contact_l0_001',
      phoneSnippet: '0933112244\nGhi chú: Lê Ngọc Vy - 45 Nguyễn Khang',
    },
    {
      label: 'msg_l0_001_04 + contact_l0_001',
      zolaRecordId: 'msg_l0_001_04',
      phoneRecordId: 'contact_l0_001',
      phoneSnippet: '0933112244\nGhi chú: Lê Ngọc Vy - 45 Nguyễn Khang',
    },
    {
      label: 'msg_l0_001_03 + call_l0_001',
      zolaRecordId: 'msg_l0_001_03',
      phoneRecordId: 'call_l0_001',
      phoneSnippet: '0933112244\nCuộc gọi đi · 2 phút 18 giây',
    },
  ])(
    'connects canonical edges, unmasks Lê Ngọc Vy, and passes confrontation ($label)',
    ({ zolaRecordId, phoneRecordId, phoneSnippet }) => {
      const taggedSuspects: TaggedEvidenceItem[] = [
        {
          suspectId: 'Tùng Sửa Xe',
          displayName: 'Tùng Sửa Xe',
          sourceApp: 'messages',
          timestamp: 1000,
          conversationId: 'thread_l0_001',
          evidence: {
            caseId: 'case_00',
            recordId: zolaRecordId,
            conversationId: 'thread_l0_001',
            clueRefId: 'CLUE-ZOLA-01',
            title: 'Tùng Sửa Xe',
            snippet: 'Nhắn với Tùng Sửa Xe',
          },
        },
        {
          suspectId: 'Tùng Sửa Xe',
          displayName: 'Tùng Sửa Xe',
          sourceApp: 'phone',
          timestamp: 2000,
          evidence: {
            caseId: 'case_00',
            recordId: phoneRecordId,
            clueRefId: 'CLUE-PHONE-02',
            title: 'Tùng Sửa Xe',
            snippet: phoneSnippet,
          },
        },
        {
          suspectId: 'Vợ',
          displayName: 'Vợ',
          sourceApp: 'messages',
          timestamp: 3000,
          conversationId: 'thread_016',
          evidence: {
            caseId: 'case_00',
            recordId: 'msg_l0_002_05',
            conversationId: 'thread_016',
            clueRefId: 'CLUE-ZOLA-07',
            title: 'Vợ',
            snippet: 'Anh đang ngồi công ty fix lỗi gấp',
          },
        },
        {
          suspectId: 'Vợ',
          displayName: 'Vợ',
          sourceApp: 'messages',
          timestamp: 4000,
          evidence: {
            caseId: 'case_00',
            recordId: 'photo_l0_007',
            clueRefId: 'CLUE-PHOT-07',
            title: 'Vợ',
            snippet: 'Đang cày đây này.',
          },
        },
      ];

      // The wife's tags are in the shape of a save made before her chat moved to Zola.
      const derivedNodes = deriveNodesFromTaggedEvidence(kg, normalizeTaggedSuspects(taggedSuspects as TaggedSuspect[]));
      const { placedNodes } = restoreCorkboardState(null, derivedNodes);

      const zolaNode = placedNodes.find(
        n => n.sourceAppId === 'messages' && (n.conversationId === 'thread_l0_001' || n.recordRefId === 'thread_l0_001'),
      );
      const phoneNode = placedNodes.find(n => n.sourceAppId === 'phone');
      const alibiNode = placedNodes.find(n => n.nodeId === 'node_record_zola_alibi');
      const photoNode = placedNodes.find(n => n.nodeId === 'node_record_photo_laptop');

      expect(zolaNode).toBeDefined();
      expect(phoneNode).toBeDefined();
      expect(alibiNode).toBeDefined();
      expect(photoNode).toBeDefined();

      const aliasEdgeRes = createEdgeBetweenNodes(kg, [], zolaNode!.nodeId, phoneNode!.nodeId, placedNodes);
      expect(getStringLinks(kg, aliasEdgeRes.newEdge!, placedNodes).map(edge => edge.edgeId))
        .toContain('edge_l0_alias_identity');

      const alibiEdgeRes = createEdgeBetweenNodes(
        kg,
        [aliasEdgeRes.newEdge!],
        alibiNode!.nodeId,
        photoNode!.nodeId,
        placedNodes,
      );
      expect(getStringLinks(kg, alibiEdgeRes.newEdge!, placedNodes).map(edge => edge.edgeId))
        .toContain('edge_l0_alibi_laptop');

      const activeEdges = [aliasEdgeRes.newEdge!, alibiEdgeRes.newEdge!];
      const unmaskedIds = evaluateUnmaskedSuspects(kg, activeEdges, placedNodes);
      expect(unmaskedIds).toContain('node_suspect_01');

      const suspectsOnBoard = getSuspectsOnBoard({
        placedNodes,
        caseConfig: case00,
        knowledgeGraph: kg,
        edges: activeEdges,
        unmaskedSuspectIds: unmaskedIds,
      });
      const suspect01 = suspectsOnBoard.find(s => s.id === 'suspect_01');
      expect(suspect01?.isUnmasked).toBe(true);
      // The link unmasks, but name and picture stay those of the card on the board.
      expect(suspect01?.displayName).toBe('Tùng Sửa Xe');
      expect(suspect01?.avatarName).toBe('Tùng Sửa Xe');

      const partialPreflight = calculateConfrontationPreflight({
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges: [aliasEdgeRes.newEdge!],
        placedNodes,
        taggedSuspects,
        accusedSuspectId: 'suspect_01',
        unmaskedSuspectIds: unmaskedIds,
      });
      expect(partialPreflight.successRate).toBe(50);
      expect(partialPreflight.potentialStars).toBe(0);

      const preflight = calculateConfrontationPreflight({
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
        taggedSuspects,
        accusedSuspectId: 'suspect_01',
        unmaskedSuspectIds: unmaskedIds,
      });
      expect(preflight.successRate).toBe(100);

      let session = createScriptedConfrontation({
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
        accusedSuspectId: 'suspect_01',
        currentStrikes: 5,
      })!;
      expect(session.isWrongSuspect).toBe(false);
      expect(session.isSafePractice).toBe(true);

      session = advanceScriptedConfrontation(session, 'choice_l0_01', {
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
      });
      expect(session.phase).toBe('beat');

      session = advanceScriptedConfrontation(session, 'choice_l0_03', {
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
      });
      expect(session.phase).toBe('beat');

      session = advanceScriptedConfrontation(session, 'choice_l0_05', {
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
      });
      expect(session.phase).toBe('ending');

      session = advanceScriptedConfrontation(session, 'choice_l0_06', {
        caseConfig: case00,
        knowledgeGraph: kg,
        activeEdges,
        placedNodes,
      });
      expect(session.phase).toBe('resolved');
      expect(session.stars).toBe(3);
      expect(session.newStrikesRemaining).toBe(5);
    },
  );

  const connectedSession = (edgeIds: string[], choiceIds: string[]) => {
    const context = {
      caseConfig: case00,
      knowledgeGraph: kg,
      activeEdges: kg.edges.filter(edge => edgeIds.includes(edge.edgeId)),
      placedNodes: [],
    };
    return choiceIds.reduce(
      (session, choiceId) => advanceScriptedConfrontation(session, choiceId, context),
      createScriptedConfrontation({ ...context, accusedSuspectId: 'suspect_01', currentStrikes: 5 })!,
    );
  };

  it('keeps lead lines spoiler-free until their edge is connected', () => {
    const [beat1, beat2] = case00.confrontationScript!.beats.map(beat => beat.choices.find(c => c.isLead)!);
    const lineFor = (edgeIds: string[], choiceIds: string[], leadId: string) =>
      connectedSession(edgeIds, choiceIds).choices.find(c => c.choiceId === leadId)!.wifeLine;
    const both = ['edge_l0_alias_identity', 'edge_l0_alibi_laptop'];

    expect(lineFor([], ['choice_l0_01'], beat1.choiceId)).toBe(beat1.unverifiedWifeLine);
    expect(lineFor(['edge_l0_alias_identity'], ['choice_l0_01', 'choice_l0_03'], beat2.choiceId)).toBe(beat2.unverifiedWifeLine);
    expect(lineFor(both, ['choice_l0_01'], beat1.choiceId)).toBe(beat1.wifeLine);
    expect(lineFor(both, ['choice_l0_01', 'choice_l0_03'], beat2.choiceId)).toBe(beat2.wifeLine);
    for (const lead of [beat1, beat2]) {
      expect(lead.unverifiedWifeLine).not.toMatch(/Vy|0933|Nguyễn Khang|ảnh/i);
    }
  });

  it('gives each ending its own husband reply', () => {
    const replies = case00.confrontationScript!.ending.map(c => c.husbandLine);
    expect(new Set(replies).size).toBe(replies.length);
  });

  it('does not deduct strikes on Level 0 safe-practice failure', () => {
    let session = createScriptedConfrontation({
      caseConfig: case00,
      knowledgeGraph: kg,
      activeEdges: [],
      placedNodes: [],
      accusedSuspectId: 'suspect_01',
      currentStrikes: 5,
    })!;

    session = advanceScriptedConfrontation(session, 'choice_l0_01', {
      caseConfig: case00,
      knowledgeGraph: kg,
      activeEdges: [],
      placedNodes: [],
    });
    session = advanceScriptedConfrontation(session, 'choice_l0_03', {
      caseConfig: case00,
      knowledgeGraph: kg,
      activeEdges: [],
      placedNodes: [],
    });

    expect(session.phase).toBe('failed');
    expect(session.isSafePractice).toBe(true);
    expect(session.newStrikesRemaining).toBe(5);
    expect(session.isMaxStrikesReached).toBe(false);
  });

  describe('dialogue follows the cards and strings on the board', () => {
    const card = (nodeId: string) => ({ ...kg.nodes.find(node => node.nodeId === nodeId)!, x: 0, y: 0 });
    const cards = ['node_record_zola_tung', 'node_record_phone_contact', 'node_record_zola_alibi',
      'node_record_photo_cafe', 'node_record_photo_laptop', 'node_suspect_02'].map(card);
    const edges = (...ids: string[]) => kg.edges.filter(edge => ids.includes(edge.edgeId));
    const run = (choiceIds: string[], activeEdges = edges(), placedNodes = cards, accusedSuspectId = 'suspect_01') => {
      const context = { caseConfig: case00, knowledgeGraph: kg, activeEdges, placedNodes };
      return choiceIds.reduce(
        (session, choiceId) => advanceScriptedConfrontation(session, choiceId, context),
        createScriptedConfrontation({ ...context, accusedSuspectId, currentStrikes: 5 })!,
      );
    };

    it('tells missing cards apart from cards without a string', () => {
      expect(run(['choice_l0_01', 'choice_l0_03'], edges(), [cards[0]]).lastHusbandAudioId)
        .toBe('choice_l0_03_husband_false');
      const unlinked = run(['choice_l0_01', 'choice_l0_03']);
      expect(unlinked.lastHusbandAudioId).toBe('choice_l0_03_husband_unlinked');
      expect(unlinked.husbandLine).toBe(case00.confrontationScript!.beats[0].choices[0].unlinkedReply!.husbandLine);
      expect(unlinked).toMatchObject({ failureCause: 'unlinked', husbandMood: 'nervous',
        lastWifeAudioId: 'choice_l0_03_wife_unlinked', newStrikesRemaining: 5 });
    });

    it('lets him deny the cafe photo but not the laptop reflection', () => {
      const ask = ['choice_l0_01', 'choice_l0_03', 'choice_l0_05'];
      const cafe = run(ask, edges('edge_l0_alias_identity', 'edge_l0_alibi_photo'));
      // The laptop card is pinned, so she names it; he answers the denied clue.
      expect(cafe).toMatchObject({ phase: 'failed', failureCause: 'unlinked',
        lastWifeAudioId: 'choice_l0_05_wife_unlinked',
        lastHusbandAudioId: 'choice_l0_05_husband_denied_evidence_l0_alibi_cafe' });
      // Without the laptop card she asks about the cafe photo.
      const noLaptop = run(ask, edges('edge_l0_alias_identity', 'edge_l0_alibi_photo'),
        cards.filter(item => item.nodeId !== 'node_record_photo_laptop'));
      expect(noLaptop.lastWifeAudioId).toBe('choice_l0_05_wife_denied_evidence_l0_alibi_cafe');
      const laptop = run(ask, edges('edge_l0_alias_identity', 'edge_l0_alibi_laptop'));
      expect(laptop).toMatchObject({ phase: 'ending', lastWifeAudioId: 'choice_l0_05_wife',
        lastHusbandAudioId: 'choice_l0_05_husband_true' });
    });

    it('adds the bonus exchange only when the address string backs a won beat', () => {
      const both = ['edge_l0_alias_identity', 'edge_l0_alibi_laptop'];
      const plain = run(['choice_l0_01', 'choice_l0_03', 'choice_l0_05'], edges(...both));
      expect(plain.lastHusbandAudioId).toBe('choice_l0_05_husband_true');
      const bonus = run(['choice_l0_01', 'choice_l0_03', 'choice_l0_05'], edges(...both, 'edge_l0_address_cafe'));
      const line = case00.confrontationScript!.beats[1].choices[0].bonusReply!;
      expect(bonus).toMatchObject({
        phase: 'ending', lastWifeLine: line.wifeLine, husbandLine: line.husbandLine,
        lastWifeAudioId: 'choice_l0_05_wife_bonus', lastHusbandAudioId: 'choice_l0_05_husband_bonus',
      });
      // The address string alone wins nothing.
      expect(run(['choice_l0_01', 'choice_l0_03', 'choice_l0_05'], edges('edge_l0_alias_identity', 'edge_l0_address_cafe'))
        .lastHusbandAudioId).toBe('choice_l0_05_husband_unlinked');
    });

    it.each([
      ['suspect_02', 'choice_l0_04', 'choice_l0_04_husband_false'],
      ['node_record_photo_cafe', 'choice_l0_08', 'choice_l0_08_husband'],
    ])('fails a wrong accusation of %s with one card', (accused, choiceId, audioId) => {
      const opening = run([], edges(), cards, accused);
      expect(opening.choices.map(choice => choice.choiceId)).toEqual([choiceId]);
      expect(run([choiceId], edges(), cards, accused)).toMatchObject({
        phase: 'failed', failureCause: 'wrong_suspect', lastWifeAudioId: `${choiceId}_wife`,
        lastHusbandAudioId: audioId, newStrikesRemaining: 5,
      });
    });
  });
});
