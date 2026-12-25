import { describe, expect, it } from 'vitest';
import { loadCase } from '../case-runtime';
import { resolveContactAvatar } from '../../shared/ui/ContactAvatar';
import { deriveNodesFromTaggedEvidence, restoreCorkboardState } from './corkboardState';
import { createEdgeBetweenNodes, evaluateUnmaskedSuspects } from './graphEngine';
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
          suspectId: 'Tùng Gara',
          displayName: 'Tùng Gara',
          sourceApp: 'messages',
          timestamp: 1000,
          conversationId: 'thread_l0_001',
          evidence: {
            caseId: 'case_00',
            recordId: zolaRecordId,
            conversationId: 'thread_l0_001',
            clueRefId: 'CLUE-ZOLA-01',
            title: 'Tùng Gara',
            snippet: 'Nhắn với Tùng Gara',
          },
        },
        {
          suspectId: 'Tùng Gara',
          displayName: 'Tùng Gara',
          sourceApp: 'phone',
          timestamp: 2000,
          evidence: {
            caseId: 'case_00',
            recordId: phoneRecordId,
            clueRefId: 'CLUE-PHONE-02',
            title: 'Tùng Gara',
            snippet: phoneSnippet,
          },
        },
        {
          suspectId: 'Vợ',
          displayName: 'Vợ',
          sourceApp: 'messages',
          timestamp: 3000,
          conversationId: 'thread_l0_002',
          evidence: {
            caseId: 'case_00',
            recordId: 'msg_l0_002_05',
            conversationId: 'thread_l0_002',
            clueRefId: 'CLUE-ZOLA-07',
            title: 'Vợ',
            snippet: 'Anh đang ngồi công ty fix lỗi gấp',
          },
        },
        {
          suspectId: 'Ảnh quán cà phê',
          displayName: 'Ảnh quán cà phê',
          sourceApp: 'photos',
          timestamp: 4000,
          evidence: {
            caseId: 'case_00',
            recordId: 'photo_l0_001',
            clueRefId: 'CLUE-PHOT-05',
            title: 'Góc Phố Coffee',
            snippet: '20:25 tại 45 Nguyễn Khang',
          },
        },
      ];

      const derivedNodes = deriveNodesFromTaggedEvidence(kg, taggedSuspects);
      const { placedNodes } = restoreCorkboardState(null, derivedNodes);

      const zolaNode = placedNodes.find(
        n => n.sourceAppId === 'messages' && (n.conversationId === 'thread_l0_001' || n.recordRefId === 'thread_l0_001'),
      );
      const phoneNode = placedNodes.find(n => n.sourceAppId === 'phone');
      const alibiNode = placedNodes.find(n => n.nodeId === 'node_record_zola_alibi');
      const photoNode = placedNodes.find(n => n.nodeId === 'node_record_photo_cafe');

      expect(zolaNode).toBeDefined();
      expect(phoneNode).toBeDefined();
      expect(alibiNode).toBeDefined();
      expect(photoNode).toBeDefined();

      const aliasEdgeRes = createEdgeBetweenNodes(kg, [], zolaNode!.nodeId, phoneNode!.nodeId, placedNodes);
      expect(aliasEdgeRes.newEdge).toMatchObject({
        edgeId: 'edge_l0_alias_identity',
        isCanonical: true,
        isSmokingGun: true,
      });

      const alibiEdgeRes = createEdgeBetweenNodes(
        kg,
        [aliasEdgeRes.newEdge!],
        alibiNode!.nodeId,
        photoNode!.nodeId,
        placedNodes,
      );
      expect(alibiEdgeRes.newEdge).toMatchObject({
        edgeId: 'edge_l0_alibi_photo',
        isCanonical: true,
        isSmokingGun: true,
      });

      const activeEdges = [aliasEdgeRes.newEdge!, alibiEdgeRes.newEdge!];
      const unmaskedIds = evaluateUnmaskedSuspects(kg, activeEdges);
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
      expect(suspect01?.displayName).toBe('Lê Ngọc Vy');
      expect(resolveContactAvatar(suspect01!.avatarName!)).toMatchObject({ index: 28 });
      const masked = getSuspectsOnBoard({ placedNodes, caseConfig: case00, knowledgeGraph: kg })
        .find(s => s.id === 'suspect_01');
      expect(masked?.displayName).toBe('Tùng Gara');
      expect(resolveContactAvatar(masked!.avatarName!)).toMatchObject({ index: 11 });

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
    const [beat1, beat2] = case00.confrontationScript!.beats.map(beat => beat.choices.find(c => c.requiredEdgeIds)!);
    const lineFor = (edgeIds: string[], choiceIds: string[], leadId: string) =>
      connectedSession(edgeIds, choiceIds).choices.find(c => c.choiceId === leadId)!.wifeLine;
    const both = ['edge_l0_alias_identity', 'edge_l0_alibi_photo'];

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
});
