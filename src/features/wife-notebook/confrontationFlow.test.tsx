import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { case01 } from '../../data/cases';
import { case02Fixture as case02, case03Fixture as case03 } from '../../tests/helpers/caseFixtures';
import type { CaseGraphEdge } from '../../shared/contracts/knowledge-graph';
import { LEVEL_01_KNOWLEDGE_GRAPH } from './level01Fixture';
import {
  advanceScriptedConfrontation,
  createScriptedConfrontation,
  evaluateConfrontation,
  hasConfrontationScript,
} from './confrontationEngine';
import { ConfrontationModal } from './components/ConfrontationModal';
import { selectTableCards } from './components/interrogation/proofCardSelection';
import { HUSBAND_COMIC_ASSETS, HusbandCharacterImage } from './components/HusbandCharacterImage';
import {
  TYPEWRITER_CHAR_MS,
  TYPEWRITER_MAX_DURATION_MS,
  getTypewriterStepMs,
} from './confrontationMotion';
import { husbandFixture } from '../../tests/helpers/husbandFixture';

const motionPrefs = vi.hoisted(() => ({ reduced: false }));
vi.mock('motion/react', async importOriginal => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => motionPrefs.reduced,
}));

const VERIFIED_EDGES_ALL: CaseGraphEdge[] = [
  {
    edgeId: 'edge_order_phone',
    sourceNodeId: 'node_record_ecommerce_order',
    targetNodeId: 'node_bridge_phone',
    relationship: 'bridges_identity',
    isCanonical: true,
    isSmokingGun: true,
  },
  {
    edgeId: 'edge_order_name',
    sourceNodeId: 'node_record_ecommerce_order',
    targetNodeId: 'node_bridge_name',
    relationship: 'bridges_identity',
    isCanonical: true,
    isSmokingGun: true,
  },
  {
    edgeId: 'edge_alibi_contradiction',
    sourceNodeId: 'node_record_wife_alibi',
    targetNodeId: 'node_record_bank_receipt',
    relationship: 'contradicts_alibi',
    isCanonical: true,
    isSmokingGun: true,
  },
];

const RAW_EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
const EM_DASH_REGEX = /[\u2014\u2013]/;

describe('Beat-by-Beat Scripted Confrontation Flow & Interrogation UI', () => {
  afterEach(() => {
    motionPrefs.reduced = false;
  });

  it('Beat 1 (opening): exposes 1 common opening choice, returns confident reply, and advances to Beat 2', () => {
    const initial = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
      currentStrikes: 5,
    })!;

    expect(initial).not.toBeNull();
    expect(initial.phase).toBe('opening');
    expect(initial.husbandMood).toBe('confident');
    expect(initial.canAccuse).toBe(false);
    expect(initial.choices.map(c => c.slot)).toEqual(['left']);

    const afterLeft = advanceScriptedConfrontation(initial, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
    });

    expect(afterLeft.phase).toBe('beat');
    expect(afterLeft.beatIndex).toBe(0);
    expect(afterLeft.husbandMood).toBe('confident');
    expect(afterLeft.husbandLine).toBe(case01.confrontationScript!.opening[0].husbandLine);

    const html = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={initial}
        maxStrikes={5}
        onSelectChoice={vi.fn()}
        onContinueInvestigation={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(html).toContain('data-choice-slot="left"');
    expect(html).toContain('confrontation-choice');
    expect(html).toContain('confrontation-keycap');
    expect(html).toContain('confrontation-stage-fade');
    expect(html).toContain('data-lamp-layer="wash"');
    expect(html).toContain('data-lamp-layer="dimmer"');
    expect(html).toContain('data-lamp-layer="source"');
    expect(html).toContain('confrontation-beam-cone');
    expect(html).toContain('>1<');
    expect(html).not.toContain('>2<');
    expect(html).not.toContain('grid-cols-[1fr_44px_1fr]');
    expect(html).toContain('role="progressbar"');
    expect(RAW_EMOJI_REGEX.test(html)).toBe(false);
    expect(EM_DASH_REGEX.test(html)).toBe(false);
  });

  it('Beat stage renders character-anchored Wife recall + Husband reply and numbered vertical options 1..3', () => {
    let state = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
      currentStrikes: 5,
    })!;
    state = advanceScriptedConfrontation(state, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
    });

    const beatHtml = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={state}
        maxStrikes={5}
        onSelectChoice={vi.fn()}
        onContinueInvestigation={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(beatHtml).toContain('Vợ :');
    expect(beatHtml).toContain(`${husbandFixture.shortName} :`);
    expect(beatHtml).toContain(state.lastWifeLine!);
    expect(beatHtml).toContain(state.husbandLine!);
    expect(beatHtml).toContain('data-testid="confrontation-husband-line"');
    // Paper transcript and question cards, never truncated, no gradients or raw hex.
    expect(beatHtml).toContain('interrogation-torn');
    expect(beatHtml).toContain('interrogation-card');
    expect(beatHtml).not.toContain('font-dossier');
    expect(beatHtml).not.toContain('line-clamp');
    expect(beatHtml).not.toContain('bg-gradient');
    expect(beatHtml).not.toContain('text-[#');
    for (const choice of state.choices) {
      expect(beatHtml).toContain(`data-choice-id="${choice.choiceId}"`);
    }
    expect(beatHtml).not.toContain('Khoanh tay, tự tin');
    expect(beatHtml).not.toContain('HỒ SƠ #01');
    expect(beatHtml).not.toContain('BƯỚC ');
    expect(beatHtml).not.toContain('confrontation-chevron');
    expect(beatHtml).toContain('>1<');
    expect(beatHtml).toContain('>2<');
    expect(beatHtml).toContain('>3<');
    expect(beatHtml).not.toContain('font-mono');
    expect(RAW_EMOJI_REGEX.test(beatHtml)).toBe(false);
    expect(EM_DASH_REGEX.test(beatHtml)).toBe(false);
  });

  it('hides the roast button without a share handler', () => {
    let state = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
      currentStrikes: 5,
    })!;
    for (const choiceId of ['choice_001', 'choice_003', 'choice_006', 'choice_009', 'choice_012']) {
      state = advanceScriptedConfrontation(state, choiceId, {
        caseConfig: case01,
        knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
        activeEdges: VERIFIED_EDGES_ALL,
      });
    }
    const html = renderToStaticMarkup(
      <ConfrontationModal isOpen session={state} maxStrikes={5} onContinueInvestigation={vi.fn()} onClose={vi.fn()} />,
    );
    expect(html).toContain('data-testid="confrontation-verdict-stamp"');
    expect(html).not.toContain('Tạo thẻ Roast khoe MXH');
  });

  it('lays at most two unique proof cards on the table', () => {
    const card = (nodeId: string) => ({ nodeId, title: nodeId });
    const proofCards = { e1: [card('a'), card('b')], e2: [card('b'), card('c')] };
    expect(selectTableCards(['e1', 'e2'], proofCards).map(c => c.nodeId)).toEqual(['a', 'b']);
    expect(selectTableCards(undefined, proofCards)).toEqual([]);
    expect(selectTableCards(['missing'], proofCards)).toEqual([]);
  });

  it('getTypewriterStepMs scales cleanly and caps long lines at TYPEWRITER_MAX_DURATION_MS', () => {
    expect(getTypewriterStepMs(0)).toBe(TYPEWRITER_CHAR_MS);
    expect(getTypewriterStepMs(40)).toBe(TYPEWRITER_CHAR_MS);
    const longLineLen = 140;
    const longStep = getTypewriterStepMs(longLineLen);
    expect(longStep).toBeLessThan(TYPEWRITER_CHAR_MS);
    expect(longStep * longLineLen).toBeLessThanOrEqual(TYPEWRITER_MAX_DURATION_MS);
    expect(getTypewriterStepMs(400)).toBe(10);
  });

  it('False branch: missing evidence or red herring triggers smug mood, locks canAccuse, hides all accusation buttons, and deducts 1 strike', () => {
    let state = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
      currentStrikes: 5,
    })!;

    state = advanceScriptedConfrontation(state, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
    });

    // Attempt lead choice without edge_order_phone connected -> shows weak non-spoiler prompt
    const beat1Lead = case01.confrontationScript!.beats[0].choices.find(c => c.choiceId === 'choice_003')!;
    expect(state.choices.find(c => c.choiceId === 'choice_003')?.wifeLine).toBe(beat1Lead.unverifiedWifeLine);

    const failedMissingEdge = advanceScriptedConfrontation(state, 'choice_003', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
    });

    expect(failedMissingEdge.phase).toBe('failed');
    expect(failedMissingEdge.lastWifeLine).toBe(beat1Lead.unverifiedWifeLine);
    expect(failedMissingEdge.husbandMood).toBe('smug');
    expect(failedMissingEdge.canAccuse).toBe(false);
    expect(failedMissingEdge.choices).toEqual([]);
    expect(failedMissingEdge.newStrikesRemaining).toBe(4);
    expect(failedMissingEdge.isMaxStrikesReached).toBe(false);

    // Attempt red herring even when all canonical edges are connected
    const failedRedHerring = advanceScriptedConfrontation(state, 'choice_005', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
    });
    expect(failedRedHerring.phase).toBe('failed');
    expect(failedRedHerring.husbandMood).toBe('smug');
    expect(failedRedHerring.canAccuse).toBe(false);

    // Last strike check (currentStrikes = 1 -> 0 -> isMaxStrikesReached = true)
    let lastStrikeState = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
      currentStrikes: 1,
    })!;
    lastStrikeState = advanceScriptedConfrontation(lastStrikeState, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
    });
    lastStrikeState = advanceScriptedConfrontation(lastStrikeState, 'choice_004', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: [],
    });
    expect(lastStrikeState.newStrikesRemaining).toBe(0);
    expect(lastStrikeState.isMaxStrikesReached).toBe(true);

    // Verify DOM strictly hides all accusation/verdict actions and shows only return button
    const failedHtml = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={failedMissingEdge}
        maxStrikes={5}
        onSelectChoice={vi.fn()}
        onContinueInvestigation={vi.fn()}
        onForgiveAndAdvance={vi.fn()}
        onShareRoastCard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(failedHtml).toContain('Quay lại điều tra');
    expect(failedHtml).toContain('1/5');
    expect(failedHtml).not.toContain('Ký đơn đi');
    expect(failedHtml).not.toContain('Tha thứ &amp; Qua màn');
    expect(failedHtml).not.toContain('Chốt hồ sơ &amp; Qua màn');
    expect(failedHtml).not.toContain('Tạo thẻ Roast khoe MXH');
    expect(RAW_EMOJI_REGEX.test(failedHtml)).toBe(false);
    expect(EM_DASH_REGEX.test(failedHtml)).toBe(false);
  });

  it('False branch: Beat 2 and Beat 3 hide unverified evidence spoilers and match husband smug rebuttals', () => {
    const phoneOnlyEdges = [VERIFIED_EDGES_ALL[0]]; // only edge_order_phone
    let beat2State = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneOnlyEdges,
      accusedSuspectId: 'suspect_01',
      currentStrikes: 5,
    })!;
    beat2State = advanceScriptedConfrontation(beat2State, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneOnlyEdges,
    });
    // Beat 1 passes with edge_order_phone
    beat2State = advanceScriptedConfrontation(beat2State, 'choice_003', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneOnlyEdges,
    });
    expect(beat2State.phase).toBe('beat');
    expect(beat2State.beatIndex).toBe(1);

    const beat2Lead = case01.confrontationScript!.beats[1].choices.find(c => c.choiceId === 'choice_006')!;
    const displayedBeat2Line = beat2State.choices.find(c => c.choiceId === 'choice_006')?.wifeLine;
    expect(displayedBeat2Line).toBe(beat2Lead.unverifiedWifeLine);
    expect(displayedBeat2Line).not.toContain('Marketing');

    const failedBeat2 = advanceScriptedConfrontation(beat2State, 'choice_006', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneOnlyEdges,
    });
    expect(failedBeat2.phase).toBe('failed');
    expect(failedBeat2.lastWifeLine).toBe(beat2Lead.unverifiedWifeLine);
    expect(failedBeat2.husbandMood).toBe('smug');
    expect(failedBeat2.husbandLine).toContain('người yêu thằng Khoa tên Hương');

    // Beat 3 without edge_alibi_contradiction shows weak alibi question instead of Cơm Niêu Phố Cổ
    const phoneAndNameEdges = [VERIFIED_EDGES_ALL[0], VERIFIED_EDGES_ALL[1]];
    let beat3State = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneAndNameEdges,
      accusedSuspectId: 'suspect_01',
      currentStrikes: 5,
    })!;
    beat3State = advanceScriptedConfrontation(beat3State, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneAndNameEdges,
    });
    beat3State = advanceScriptedConfrontation(beat3State, 'choice_003', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneAndNameEdges,
    });
    beat3State = advanceScriptedConfrontation(beat3State, 'choice_006', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneAndNameEdges,
    });
    expect(beat3State.phase).toBe('beat');
    expect(beat3State.beatIndex).toBe(2);

    const beat3Lead = case01.confrontationScript!.beats[2].choices.find(c => c.choiceId === 'choice_009')!;
    const displayedBeat3Line = beat3State.choices.find(c => c.choiceId === 'choice_009')?.wifeLine;
    expect(displayedBeat3Line).toBe(beat3Lead.unverifiedWifeLine);
    expect(displayedBeat3Line).not.toContain('Cơm Niêu');

    const failedBeat3 = advanceScriptedConfrontation(beat3State, 'choice_009', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: phoneAndNameEdges,
    });
    expect(failedBeat3.phase).toBe('failed');
    expect(failedBeat3.lastWifeLine).toBe(beat3Lead.unverifiedWifeLine);
    expect(failedBeat3.husbandMood).toBe('smug');
  });

  it('False branch: accusing wrong suspect forces smug failure even if culprit edges exist', () => {
    let state = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
      accusedSuspectId: 'suspect_04',
      currentStrikes: 5,
    })!;

    state = advanceScriptedConfrontation(state, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
    });
    state = advanceScriptedConfrontation(state, 'choice_003', {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
    });

    expect(state.phase).toBe('failed');
    expect(state.husbandMood).toBe('smug');
    expect(state.canAccuse).toBe(false);
  });

  it('True multi-beat chain: progresses confident -> nervous -> nervous -> broken -> ending -> resolved', () => {
    const ctx = {
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
    };

    let state = createScriptedConfrontation({
      ...ctx,
      accusedSuspectId: 'suspect_01',
      currentStrikes: 5,
    })!;
    expect(state.husbandMood).toBe('confident');

    // Beat 1: Opening
    state = advanceScriptedConfrontation(state, 'choice_001', ctx);
    expect(state.phase).toBe('beat');
    expect(state.beatIndex).toBe(0);
    expect(state.husbandMood).toBe('confident');

    // Beat 2: choice_003 (shows full verified wifeLine) -> nervous
    expect(state.choices.find(c => c.choiceId === 'choice_003')?.wifeLine).toBe(
      case01.confrontationScript!.beats[0].choices.find(c => c.choiceId === 'choice_003')!.wifeLine,
    );
    state = advanceScriptedConfrontation(state, 'choice_003', ctx);
    expect(state.phase).toBe('beat');
    expect(state.beatIndex).toBe(1);
    expect(state.husbandMood).toBe('nervous');
    expect(state.verifiedBeatCount).toBe(1);
    expect(state.hitSeq).toBe(1);
    expect(state.canAccuse).toBe(false);

    // Beat 3: choice_006 (shows full Marketing unmask wifeLine) -> nervous
    expect(state.choices.find(c => c.choiceId === 'choice_006')?.wifeLine).toBe(
      case01.confrontationScript!.beats[1].choices.find(c => c.choiceId === 'choice_006')!.wifeLine,
    );
    state = advanceScriptedConfrontation(state, 'choice_006', ctx);
    expect(state.phase).toBe('beat');
    expect(state.beatIndex).toBe(2);
    expect(state.husbandMood).toBe('nervous');
    expect(state.verifiedBeatCount).toBe(2);
    expect(state.hitSeq).toBe(2);
    expect(state.canAccuse).toBe(false);

    // Beat 4: choice_009 (shows full alibi contradiction wifeLine) -> broken + unlocks Ending!
    expect(state.choices.find(c => c.choiceId === 'choice_009')?.wifeLine).toBe(
      case01.confrontationScript!.beats[2].choices.find(c => c.choiceId === 'choice_009')!.wifeLine,
    );
    state = advanceScriptedConfrontation(state, 'choice_009', ctx);
    expect(state.phase).toBe('ending');
    expect(state.husbandMood).toBe('broken');
    expect(state.verifiedBeatCount).toBe(3);
    expect(state.hitSeq).toBe(3);
    expect(state.canAccuse).toBe(true);
    expect(state.choices.map(c => c.choiceId)).toEqual(['choice_011', 'choice_012']);

    const endingHtml = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={state}
        maxStrikes={5}
        onSelectChoice={vi.fn()}
        onContinueInvestigation={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(endingHtml).toContain('data-choice-id="choice_011"');
    expect(endingHtml).toContain('data-choice-id="choice_012"');
    expect(endingHtml).toContain('confrontation-chevron');

    // Final Verdict Choice: Divorce vs Forgive
    const divorced = advanceScriptedConfrontation(state, 'choice_011', ctx);
    expect(divorced.phase).toBe('resolved');
    expect(divorced.stars).toBe(3);
    expect(divorced.wifeTitle).toBe('Nữ thám tử ghen tuông');
    expect(divorced.narrativeRoast).toBe(case01.groundTruth.narrativeRoast);
    expect(divorced.newStrikesRemaining).toBe(5);

    const resolvedHtml = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={divorced}
        maxStrikes={5}
        onContinueInvestigation={vi.fn()}
        onForgiveAndAdvance={vi.fn()}
        onShareRoastCard={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(resolvedHtml).toContain('BẮT QUẢ TANG NGOẠI TÌNH');
    expect(resolvedHtml).toContain('Tạo thẻ Roast khoe MXH');
    expect(resolvedHtml).toContain('Chốt hồ sơ &amp; Qua màn');
    expect(RAW_EMOJI_REGEX.test(resolvedHtml)).toBe(false);
    expect(EM_DASH_REGEX.test(resolvedHtml)).toBe(false);
    // Without an epilogue the result screen shows no banner.
    expect(resolvedHtml).not.toContain('role="alert"');

    // Epilogue banner waits for the verdict stamp; with reduced motion it shows at once.
    expect(case01.epilogueNotification).toBeTruthy();
    const render = (session: typeof state) => renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        session={session}
        epilogueNotification={case01.epilogueNotification}
        maxStrikes={5}
        onContinueInvestigation={vi.fn()}
        onForgiveAndAdvance={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(render(divorced)).not.toContain('role="alert"');
    motionPrefs.reduced = true;
    expect(render(state)).not.toContain('role="alert"');
    const epilogueHtml = render(divorced);
    expect(epilogueHtml).toContain('role="alert"');
    expect(epilogueHtml).toContain('NGUYEN THI THU HUONG');
    expect(epilogueHtml).toContain('Anh chan so em that a?');
    expect(EM_DASH_REGEX.test(epilogueHtml)).toBe(false);
  });

  it('Accusing the real electrician (suspect_02) gives his roast and a strike, never a win', () => {
    const ctx = { caseConfig: case01, knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH, activeEdges: VERIFIED_EDGES_ALL };
    let state = createScriptedConfrontation({ ...ctx, accusedSuspectId: 'suspect_02', currentStrikes: 5 })!;
    expect(state.isWrongSuspect).toBe(true);
    state = advanceScriptedConfrontation(state, 'choice_001', ctx);
    state = advanceScriptedConfrontation(state, 'choice_003', ctx);
    expect(state.phase).toBe('failed');
    expect(state.newStrikesRemaining).toBe(4);

    const result = evaluateConfrontation({
      caseConfig: case01,
      knowledgeGraph: LEVEL_01_KNOWLEDGE_GRAPH,
      activeEdges: VERIFIED_EDGES_ALL,
      unmaskedSuspectIds: [],
      currentStrikes: 5,
      accusedSuspectId: 'suspect_02',
      rngRoll: 0,
    });
    expect(result.isRedHerringAccusation).toBe(true);
    expect(result.stars).toBe(0);
    expect(result.newStrikesRemaining).toBe(4);
    expect(result.husbandDialogue).toContain('Bà ấy là mẹ anh');
  });

  it('Fallback: levels without confrontationScript (Level 2 & Level 3) safely return null and render fallback evaluation', () => {
    expect(hasConfrontationScript(case02)).toBe(false);
    expect(hasConfrontationScript(case03)).toBe(false);

    expect(
      createScriptedConfrontation({
        caseConfig: case02,
        activeEdges: [],
        currentStrikes: 4,
      }),
    ).toBeNull();
    expect(
      createScriptedConfrontation({
        caseConfig: case03,
        activeEdges: [],
        currentStrikes: 3,
      }),
    ).toBeNull();

    const evalL2 = evaluateConfrontation({
      caseConfig: case02,
      activeEdges: [],
      unmaskedSuspectIds: [],
      currentStrikes: 4,
    });
    const htmlL2 = renderToStaticMarkup(
      <ConfrontationModal
        isOpen
        evaluation={evalL2}
        maxStrikes={4}
        onContinueInvestigation={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(htmlL2).toContain('Tiếp tục điều tra');
    expect(htmlL2).toContain('1/4');
  });

  it('HusbandCharacterImage renders all 4 comic moods (confident, smug, nervous, broken) cleanly in framed and stage variants', () => {
    for (const mood of ['confident', 'smug', 'nervous', 'broken'] as const) {
      expect(HUSBAND_COMIC_ASSETS[mood]).toBeTruthy();
      const framedHtml = renderToStaticMarkup(
        <HusbandCharacterImage husbandName={husbandFixture.shortName} mood={mood} hitTrigger={1} size={172} />,
      );
      expect(framedHtml).toContain('<svg');
      expect(framedHtml).toContain(`url(#bg-${mood})`);
      expect(framedHtml).toContain(HUSBAND_COMIC_ASSETS[mood]);
      expect(framedHtml).toContain('data-lamp-layer="wash"');
      expect(framedHtml).toContain('data-lamp-layer="dimmer"');
      expect(framedHtml).toContain('data-lamp-layer="source"');
      expect(RAW_EMOJI_REGEX.test(framedHtml)).toBe(false);
      expect(EM_DASH_REGEX.test(framedHtml)).toBe(false);

      const stageHtml = renderToStaticMarkup(
        <HusbandCharacterImage husbandName={husbandFixture.shortName} mood={mood} hitTrigger={1} variant="stage" />,
      );
      expect(stageHtml).toContain('confrontation-stage-fade');
      expect(stageHtml).not.toContain('rounded-2xl');
      expect(stageHtml).not.toContain('viewBox="0 0 200 200"');
      expect(stageHtml).not.toContain('data-lamp-layer=');
      expect(stageHtml).toContain(HUSBAND_COMIC_ASSETS[mood]);
    }
  });
});
