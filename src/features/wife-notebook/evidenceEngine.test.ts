import { describe, expect, it } from 'vitest';
import { ALL_CASES } from '../../data/cases';
import type { ConfrontationBeatChoice } from '../../shared/contracts/case-schema';
import type { BoardString, CaseEvidence, CaseGraphEdge, CaseKnowledgeGraph } from '../../shared/contracts/knowledge-graph';
import { resolveBeatChoicePresentation } from './confrontationEngine';
import { evaluateBoard } from './evidenceEngine';

const edge = (beatId: string, sourceNodeId: string, targetNodeId: string): CaseGraphEdge =>
  ({ edgeId: `${sourceNodeId}${targetNodeId}`, beatId, sourceNodeId, targetNodeId, relationship: 'bridges_identity' });
const tie = (sourceNodeId: string, targetNodeId: string): BoardString =>
  ({ edgeId: `s_${sourceNodeId}${targetNodeId}`, sourceNodeId, targetNodeId });
const evidence = (evidenceId: string, beatId: string, strength: CaseEvidence['strength'], ...proof: string[]): CaseEvidence =>
  ({ evidenceId, beatId, strength, proofs: [proof] });

/** Beat one: a-b-c proves "chain", d-e and e-f are deniable and win together. Beat two owns c-g. */
const graph: CaseKnowledgeGraph = {
  nodes: [],
  edges: [edge('one', 'a', 'b'), edge('one', 'b', 'c'), edge('two', 'c', 'g'), edge('one', 'd', 'e'), edge('one', 'h', 'f')],
  evidence: [
    evidence('chain', 'one', 'undeniable', 'a', 'c'),
    evidence('soft1', 'one', 'deniable', 'd', 'e'),
    evidence('soft2', 'one', 'deniable', 'h', 'f'),
    evidence('far', 'two', 'undeniable', 'a', 'g'),
  ],
  combinedEvidence: [{ beatId: 'one', evidenceIds: ['soft1', 'soft2'] }],
};

describe('evidence engine', () => {
  it('proves through a chain: three cards, two strings, one red group', () => {
    const board = evaluateBoard(graph, [tie('a', 'b'), tie('b', 'c')]);
    expect([...board.provenIds]).toEqual(['chain']);
    expect(board.wonBeats.get('one')).toBe('undeniable');
    expect(board.redStringIds).toEqual(['s_ab', 's_bc']);
  });

  it('does not bridge through a link of another question', () => {
    const board = evaluateBoard(graph, [tie('a', 'b'), tie('b', 'c'), tie('c', 'g')]);
    expect(board.provenIds.has('far')).toBe(false);
    expect(board.wonBeats.has('two')).toBe(false);
    expect(board.redStringIds).toEqual(['s_ab', 's_bc']);
  });

  it('does not bridge through a string with no true link', () => {
    const board = evaluateBoard(graph, [tie('a', 'b'), tie('b', 'x'), tie('x', 'c')]);
    expect(board.provenIds.size).toBe(0);
    expect(board.redStringIds).toEqual([]);
  });

  it('loses the proof when a string of the chain is cut', () => {
    const strings = [tie('a', 'b'), tie('b', 'c')];
    expect(evaluateBoard(graph, strings).wonBeats.size).toBe(1);
    const cut = evaluateBoard(graph, strings.slice(1));
    expect(cut.wonBeats.size).toBe(0);
    expect(cut.redStringIds).toEqual([]);
  });

  it('wins with two deniable facts of one question, never with one', () => {
    expect(evaluateBoard(graph, [tie('d', 'e')]).wonBeats.size).toBe(0);
    const both = evaluateBoard(graph, [tie('d', 'e'), tie('h', 'f')]);
    expect(both.wonBeats.get('one')).toBe('combined');
    expect(both.redStringIds).toEqual(['s_de', 's_hf']);
  });

  it('answers a deniable fact with its own denial and keeps the lead unverified', () => {
    const choice: ConfrontationBeatChoice = {
      choiceId: 'c', slot: 'up', isLead: true, wifeLine: 'sure', unverifiedWifeLine: 'unsure',
      combinedWifeLine: 'both',
      onTrue: { husbandLine: 'caught', husbandMood: 'nervous' },
      onFalse: { husbandLine: 'what?', husbandMood: 'smug' },
      deniedReplies: [{ evidenceId: 'soft2', husbandLine: 'so what', husbandMood: 'smug' }],
    };
    const say = (...strings: BoardString[]) =>
      resolveBeatChoicePresentation(choice, 'one', { knowledgeGraph: graph, activeEdges: strings, placedNodes: [] });
    expect(say(tie('h', 'f'))).toMatchObject({
      wifeLine: 'unsure', matched: false, expectedHusbandAudioId: 'c_husband_denied_soft2',
      reply: { husbandLine: 'so what' },
    });
    expect(say(tie('d', 'e'))).toMatchObject({ expectedHusbandAudioId: 'c_husband_false', reply: { husbandLine: 'what?' } });
    expect(say(tie('d', 'e'), tie('h', 'f'))).toMatchObject({
      wifeLine: 'both', matched: true, wifeAudioId: 'c_wife_combined',
    });
  });

  it('wins the Level 2 last question by chaining video time to the Grap trip', () => {
    const level = ALL_CASES.case_02.knowledgeGraph!;
    const first = tie('node_l2_zola_wife_video', 'node_l2_photo_video');
    const second = tie('node_l2_photo_video', 'node_l2_grap_trip');
    expect(evaluateBoard(level, [first]).wonBeats.size).toBe(0);
    const board = evaluateBoard(level, [first, second]);
    expect(board.wonBeats.get('l2_beat_004')).toBe('undeniable');
    expect(board.redStringIds).toEqual([first.edgeId, second.edgeId]);
  });
});

describe.each(Object.entries(ALL_CASES))('%s evidence data', (_caseId, config) => {
  const data = config.knowledgeGraph!;
  const beats = config.confrontationScript!.beats;
  const nodeIds = new Set(data.nodes.map(node => node.nodeId));
  const combined = data.combinedEvidence ?? [];
  const byId = new Map(data.evidence.map(item => [item.evidenceId, item]));
  const lead = (beatId: string) => beats.find(beat => beat.beatId === beatId)!.choices.find(choice => choice.isLead)!;
  /** Strings that tie one proof along the links of its own question. */
  const stringsFor = (item: CaseEvidence, proof: string[]) => {
    const links = data.edges.filter(link => link.beatId === item.beatId);
    const reached = new Set([proof[0]]);
    const path = new Map<string, BoardString[]>([[proof[0], []]]);
    for (const nodeId of reached) {
      for (const link of links) {
        const ends = [link.sourceNodeId, link.targetNodeId];
        const next = ends[0] === nodeId ? ends[1] : ends[1] === nodeId ? ends[0] : undefined;
        if (!next || reached.has(next)) continue;
        reached.add(next);
        path.set(next, [...path.get(nodeId)!, tie(nodeId, next)]);
      }
    }
    expect(proof.filter(id => !reached.has(id)), item.evidenceId).toEqual([]);
    return [...new Map(proof.flatMap(id => path.get(id)!).map(string => [string.edgeId, string])).values()];
  };

  it('links only known cards of known questions', () => {
    const beatIds = beats.map(beat => beat.beatId);
    for (const link of data.edges) {
      expect(beatIds, link.edgeId).toContain(link.beatId);
      expect(nodeIds.has(link.sourceNodeId) && nodeIds.has(link.targetNodeId), link.edgeId).toBe(true);
    }
    for (const item of data.evidence) expect(beatIds, item.evidenceId).toContain(item.beatId);
  });

  it('never lets two questions share a proof', () => {
    const owners = new Map<string, string>();
    for (const item of data.evidence) {
      for (const proof of item.proofs) {
        const key = [...proof].sort().join('|');
        expect(owners.get(key) ?? item.beatId, key).toBe(item.beatId);
        owners.set(key, item.beatId);
      }
    }
  });

  it('gives every question an undeniable fact and one lead', () => {
    for (const beat of beats) {
      expect(data.evidence.some(item => item.beatId === beat.beatId && item.strength === 'undeniable'), beat.beatId).toBe(true);
      const leads = beat.choices.filter(choice => choice.isLead);
      expect(leads, beat.beatId).toHaveLength(1);
      expect(leads[0].onTrue && leads[0].unverifiedWifeLine, beat.beatId).toBeTruthy();
    }
  });

  it('can prove every proof, and no single deniable fact wins', () => {
    for (const item of data.evidence) {
      for (const proof of item.proofs) {
        const board = evaluateBoard(data, stringsFor(item, proof));
        expect(board.provenIds.has(item.evidenceId), item.evidenceId).toBe(true);
        if (item.strength === 'deniable') expect(board.wonBeats.has(item.beatId), item.evidenceId).toBe(false);
      }
    }
  });

  it('pairs and denials name deniable facts of their own question', () => {
    const deniableIn = (id: string, beatId: string) =>
      byId.get(id)?.strength === 'deniable' && byId.get(id)?.beatId === beatId;
    for (const pair of combined) {
      expect(new Set(pair.evidenceIds).size).toBe(2);
      for (const id of pair.evidenceIds) expect(deniableIn(id, pair.beatId), id).toBe(true);
      expect(lead(pair.beatId).combinedWifeLine, pair.beatId).toBeTruthy();
    }
    for (const beat of beats) {
      for (const reply of lead(beat.beatId).deniedReplies ?? []) {
        expect(deniableIn(reply.evidenceId, beat.beatId), reply.evidenceId).toBe(true);
      }
    }
  });
});
