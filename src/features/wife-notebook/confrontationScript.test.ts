import { describe, expect, it } from 'vitest';
import { case00, case01, case02, case03 } from '../../data/cases';

const LEVEL_01_KNOWLEDGE_GRAPH = case01.knowledgeGraph!;

describe('Level 1 confrontationScript data', () => {
  const script = case01.confrontationScript!;
  it('opens with a single common confident choice', () => {
    expect(script.opening.map(choice => choice.slot)).toEqual(['left']);
    expect(script.opening.every(choice => choice.husbandMood === 'confident')).toBe(true);
    expect(script.opening[0].wifeLine).toBe(
      'Thịnh, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?',
    );
  });

  it('says what is still to prove on every beat with a lead, in every level', () => {
    for (const { confrontationScript } of [case00, case01, case02, case03]) {
      for (const beat of confrontationScript!.beats) {
        if (beat.choices.some(choice => choice.isLead)) expect(beat.missingProof, beat.beatId).toBeTruthy();
      }
    }
  });

  it('gives every beat one lead marked isLead, unique slots, non-spoiler weak prompts, and smug fallbacks', () => {
    script.beats.forEach((beat, index) => {
      const leads = beat.choices.filter(choice => choice.isLead);
      expect(leads).toHaveLength(1);
      expect(leads[0].unverifiedWifeLine).toBeTruthy();
      expect(leads[0].unverifiedWifeLine).not.toBe(leads[0].wifeLine);
      expect(leads[0].onTrue!.husbandMood).toBe(index === script.beats.length - 1 ? 'broken' : 'nervous');
      // Weak cards reuse slots; confrontationGraded.test.tsx checks the slots of the cards shown together.
      const authored = beat.choices.filter(choice => !choice.isWeak);
      expect(new Set(authored.map(choice => choice.slot)).size).toBe(authored.length);
      expect(beat.choices.every(choice => choice.onFalse.husbandMood === 'smug')).toBe(true);
    });
  });

  it('asks a lead for every question that has evidence before the confession', () => {
    const asked = script.beats.filter(beat => beat.choices.some(choice => choice.isLead)).map(beat => beat.beatId);
    expect(new Set(LEVEL_01_KNOWLEDGE_GRAPH.evidence.map(item => item.beatId))).toEqual(new Set(asked));
  });

  it('uses no em dashes in any line', () => {
    expect(JSON.stringify(script)).not.toMatch(/[\u2014\u2013]/);
  });
});
