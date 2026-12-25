import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCase } from '../case-runtime';
import {
  advanceScriptedConfrontation,
  createScriptedConfrontation,
} from './confrontationEngine';
import {
  ConfrontationAudioPlayer,
  buildEstimatedSpeechEnvelope,
  buildSpeechEnvelopeFromSamples,
  buildTextProgressTable,
  computeRevealedCharCount,
  getSpeechProgressAtTime,
  hasConfrontationAudioManifest,
  type AudioContextPort,
  type HtmlAudioPort,
} from './confrontationAudio';
import { ConfrontationModal } from './components/ConfrontationModal';

function decodePcm16MonoWav(filePath: string): { samples: Float32Array; sampleRate: number } {
  const buf = readFileSync(filePath);
  const sampleRate = buf.readUInt32LE(24);
  const dataBytes = buf.readUInt32LE(40);
  const sampleCount = Math.floor(dataBytes / 2);
  const samples = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    samples[i] = buf.readInt16LE(44 + i * 2) / 32768;
  }
  return { samples, sampleRate };
}

function assertAllScriptClipsPresent(caseId: 'case_01' | 'case_02', audioDirRelative: string, expectedCount: number) {
  const caseConfig = loadCase(caseId);
  const script = caseConfig.confrontationScript!;
  const audioDir = join(process.cwd(), audioDirRelative);
  const manifest = JSON.parse(readFileSync(join(audioDir, 'manifest.json'), 'utf8')) as {
    totalClips: number;
    expectedClips: number;
    blockedReason?: string;
    items: Array<{ id: string; file: string; durationSec: number; sourceText?: string }>;
  };

  expect(manifest.totalClips).toBe(expectedCount);
  expect(manifest.expectedClips).toBe(expectedCount);
  expect(manifest.blockedReason).toBeUndefined();
  expect(manifest.items).toHaveLength(expectedCount);

  const byId = new Map(manifest.items.map(item => [item.id, item]));
  const expectedEntries: Array<{ id: string; text: string }> = [];

  for (const c of script.opening) {
    expectedEntries.push({ id: `${c.choiceId}_wife`, text: c.wifeLine });
    expectedEntries.push({ id: `${c.choiceId}_husband`, text: c.husbandLine });
  }
  for (const beat of script.beats) {
    for (const c of beat.choices) {
      expectedEntries.push({ id: `${c.choiceId}_wife`, text: c.wifeLine });
      if (c.unverifiedWifeLine) {
        expectedEntries.push({ id: `${c.choiceId}_wife_unverified`, text: c.unverifiedWifeLine });
      }
      if (c.onTrue) {
        expectedEntries.push({ id: `${c.choiceId}_husband_true`, text: c.onTrue.husbandLine });
      }
      if (c.onFalse) {
        expectedEntries.push({ id: `${c.choiceId}_husband_false`, text: c.onFalse.husbandLine });
      }
    }
  }
  for (const c of script.ending) {
    expectedEntries.push({ id: `${c.choiceId}_wife`, text: c.wifeLine });
    expectedEntries.push({ id: `${c.choiceId}_husband`, text: c.husbandLine });
  }

  expect(expectedEntries).toHaveLength(expectedCount);
  for (const entry of expectedEntries) {
    const item = byId.get(entry.id);
    expect(item, `Missing manifest entry for ${entry.id}`).toBeDefined();
    expect(existsSync(join(audioDir, item!.file)), `Missing audio file ${item!.file}`).toBe(true);
    expect(item!.sourceText).toBe(entry.text);
  }
}

describe('Confrontation audio mapping, speech-sync, and playback', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('maps every Level 2 choice branch to deterministic wife and husband audio IDs matching manifest.json', () => {
    const case02 = loadCase('case_02');
    const kg = case02.knowledgeGraph!;
    const manifestPath = join(process.cwd(), 'public/audio/confrontation/level_02/manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      items: Array<{ id: string; file: string; durationSec: number }>;
    };
    const manifestIds = new Set(manifest.items.map(item => item.id));

    expect(hasConfrontationAudioManifest('case_02')).toBe(true);
    expect(hasConfrontationAudioManifest('case_01')).toBe(true);
    expect(hasConfrontationAudioManifest('case_00')).toBe(false);

    // 1) Opening
    let state = createScriptedConfrontation({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: [],
      currentStrikes: 4,
    })!;
    expect(state.caseId).toBe('case_02');
    expect(state.choices[0].wifeAudioId).toBe('l2_choice_001_wife');
    expect(state.choices[0].expectedHusbandAudioId).toBe('l2_choice_001_husband');
    expect(manifestIds.has('l2_choice_001_wife')).toBe(true);
    expect(manifestIds.has('l2_choice_001_husband')).toBe(true);

    // 2) Unverified lead & red herring audio IDs
    const beat1Unverified = advanceScriptedConfrontation(state, 'l2_choice_001', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: [],
    });
    expect(beat1Unverified.lastWifeAudioId).toBe('l2_choice_001_wife');
    expect(beat1Unverified.lastHusbandAudioId).toBe('l2_choice_001_husband');
    expect(beat1Unverified.choices.map(c => c.wifeAudioId)).toEqual([
      'l2_choice_003_wife_unverified',
      'l2_choice_004_wife',
      'l2_choice_005_wife',
    ]);
    expect(beat1Unverified.choices.map(c => c.expectedHusbandAudioId)).toEqual([
      'l2_choice_003_husband_false',
      'l2_choice_004_husband_false',
      'l2_choice_005_husband_false',
    ]);

    const failedBeat1 = advanceScriptedConfrontation(beat1Unverified, 'l2_choice_003', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: [],
    });
    expect(failedBeat1.lastWifeAudioId).toBe('l2_choice_003_wife_unverified');
    expect(failedBeat1.lastHusbandAudioId).toBe('l2_choice_003_husband_false');

    // 3) Verified full chain + cross-check missing clips against manifest
    const allSmokingGuns = [
      {
        edgeId: 'edge_l2_sg1_mask',
        sourceNodeId: 'a',
        targetNodeId: 'b',
        relationship: 'bridges_identity' as const,
        isCanonical: true,
        isSmokingGun: true,
      },
      {
        edgeId: 'edge_l2_sg2_subaccount',
        sourceNodeId: 'c',
        targetNodeId: 'd',
        relationship: 'contradicts_alibi' as const,
        isCanonical: true,
        isSmokingGun: true,
      },
      {
        edgeId: 'edge_l2_sg3_gift',
        sourceNodeId: 'e',
        targetNodeId: 'f',
        relationship: 'contradicts_alibi' as const,
        isCanonical: true,
        isSmokingGun: true,
      },
      {
        edgeId: 'edge_l2_sg4_alibi',
        sourceNodeId: 'g',
        targetNodeId: 'h',
        relationship: 'contradicts_alibi' as const,
        isCanonical: true,
        isSmokingGun: true,
      },
    ];
    state = advanceScriptedConfrontation(state, 'l2_choice_001', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(state.choices.find(c => c.choiceId === 'l2_choice_003')?.wifeAudioId).toBe('l2_choice_003_wife');
    expect(state.choices.find(c => c.choiceId === 'l2_choice_003')?.expectedHusbandAudioId).toBe('l2_choice_003_husband_true');

    state = advanceScriptedConfrontation(state, 'l2_choice_003', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(state.lastWifeAudioId).toBe('l2_choice_003_wife');
    expect(state.lastHusbandAudioId).toBe('l2_choice_003_husband_true');

    state = advanceScriptedConfrontation(state, 'l2_choice_006', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(state.lastWifeAudioId).toBe('l2_choice_006_wife');
    expect(state.lastHusbandAudioId).toBe('l2_choice_006_husband_true');

    state = advanceScriptedConfrontation(state, 'l2_choice_009', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(state.lastWifeAudioId).toBe('l2_choice_009_wife');
    expect(state.lastHusbandAudioId).toBe('l2_choice_009_husband_true');

    state = advanceScriptedConfrontation(state, 'l2_choice_011', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(state.lastWifeAudioId).toBe('l2_choice_011_wife');
    expect(state.lastHusbandAudioId).toBe('l2_choice_011_husband_true');
    expect(state.choices.map(c => c.wifeAudioId)).toEqual(['l2_choice_012_wife', 'l2_choice_013_wife']);
    expect(state.choices.map(c => c.expectedHusbandAudioId)).toEqual([
      'l2_choice_012_husband',
      'l2_choice_013_husband',
    ]);

    const resolved = advanceScriptedConfrontation(state, 'l2_choice_012', {
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: allSmokingGuns,
    });
    expect(resolved.lastWifeAudioId).toBe('l2_choice_012_wife');
    expect(resolved.lastHusbandAudioId).toBe('l2_choice_012_husband');
  });

  it('has all 32/32 Level 2 audio clips on disk and in manifest.json, including l2_choice_010_husband_false and l2_choice_011_husband_false', () => {
    const case02 = loadCase('case_02');
    const kg = case02.knowledgeGraph!;
    assertAllScriptClipsPresent('case_02', 'public/audio/confrontation/level_02', 32);

    // Verify engine state transitions produce the two newly added false-rebuttal IDs.
    const sgEdgesExceptAlibi = [
      { edgeId: 'edge_l2_sg1_mask', sourceNodeId: 'a', targetNodeId: 'b', relationship: 'bridges_identity' as const, isCanonical: true, isSmokingGun: true },
      { edgeId: 'edge_l2_sg2_subaccount', sourceNodeId: 'c', targetNodeId: 'd', relationship: 'contradicts_alibi' as const, isCanonical: true, isSmokingGun: true },
      { edgeId: 'edge_l2_sg3_gift', sourceNodeId: 'e', targetNodeId: 'f', relationship: 'contradicts_alibi' as const, isCanonical: true, isSmokingGun: true },
    ];
    let beat3State = createScriptedConfrontation({
      caseConfig: case02,
      knowledgeGraph: kg,
      activeEdges: sgEdgesExceptAlibi,
      currentStrikes: 4,
    })!;
    beat3State = advanceScriptedConfrontation(beat3State, 'l2_choice_001', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    beat3State = advanceScriptedConfrontation(beat3State, 'l2_choice_003', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    beat3State = advanceScriptedConfrontation(beat3State, 'l2_choice_006', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    expect(beat3State.choices.find(c => c.choiceId === 'l2_choice_010')?.expectedHusbandAudioId).toBe('l2_choice_010_husband_false');

    const fail010 = advanceScriptedConfrontation(beat3State, 'l2_choice_010', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    expect(fail010.phase).toBe('failed');
    expect(fail010.lastWifeAudioId).toBe('l2_choice_010_wife');
    expect(fail010.lastHusbandAudioId).toBe('l2_choice_010_husband_false');

    const beat4State = advanceScriptedConfrontation(beat3State, 'l2_choice_009', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    expect(beat4State.choices.find(c => c.choiceId === 'l2_choice_011')?.wifeAudioId).toBe('l2_choice_011_wife_unverified');
    expect(beat4State.choices.find(c => c.choiceId === 'l2_choice_011')?.expectedHusbandAudioId).toBe('l2_choice_011_husband_false');

    const fail011 = advanceScriptedConfrontation(beat4State, 'l2_choice_011', { caseConfig: case02, knowledgeGraph: kg, activeEdges: sgEdgesExceptAlibi });
    expect(fail011.phase).toBe('failed');
    expect(fail011.lastWifeAudioId).toBe('l2_choice_011_wife_unverified');
    expect(fail011.lastHusbandAudioId).toBe('l2_choice_011_husband_false');
  });

  it('has all 28/28 Level 1 audio clips on disk and in manifest.json and maps all Level 1 branches deterministically', () => {
    const case01 = loadCase('case_01');
    const kg = case01.knowledgeGraph!;
    assertAllScriptClipsPresent('case_01', 'public/audio/confrontation/level_01', 28);

    const initial = createScriptedConfrontation({
      caseConfig: case01,
      knowledgeGraph: kg,
      activeEdges: [],
      currentStrikes: 5,
    })!;
    expect(initial.caseId).toBe('case_01');
    expect(initial.choices[0].wifeAudioId).toBe('choice_001_wife');
    expect(initial.choices[0].expectedHusbandAudioId).toBe('choice_001_husband');

    // Unverified beat 1 + red herrings
    const beat1Unverified = advanceScriptedConfrontation(initial, 'choice_001', {
      caseConfig: case01,
      knowledgeGraph: kg,
      activeEdges: [],
    });
    expect(beat1Unverified.lastWifeAudioId).toBe('choice_001_wife');
    expect(beat1Unverified.lastHusbandAudioId).toBe('choice_001_husband');
    expect(beat1Unverified.choices.map(c => c.wifeAudioId)).toEqual([
      'choice_003_wife_unverified',
      'choice_004_wife',
      'choice_005_wife',
    ]);
    expect(beat1Unverified.choices.map(c => c.expectedHusbandAudioId)).toEqual([
      'choice_003_husband_false',
      'choice_004_husband_false',
      'choice_005_husband_false',
    ]);

    // Full verified Level 1 progression
    const allSmokingGuns = [
      { edgeId: 'edge_order_phone', sourceNodeId: 'a', targetNodeId: 'b', relationship: 'bridges_identity' as const, isCanonical: true, isSmokingGun: true },
      { edgeId: 'edge_order_name', sourceNodeId: 'c', targetNodeId: 'd', relationship: 'bridges_identity' as const, isCanonical: true, isSmokingGun: true },
      { edgeId: 'edge_alibi_contradiction', sourceNodeId: 'e', targetNodeId: 'f', relationship: 'contradicts_alibi' as const, isCanonical: true, isSmokingGun: true },
    ];
    let state = advanceScriptedConfrontation(initial, 'choice_001', { caseConfig: case01, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    state = advanceScriptedConfrontation(state, 'choice_003', { caseConfig: case01, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(state.lastWifeAudioId).toBe('choice_003_wife');
    expect(state.lastHusbandAudioId).toBe('choice_003_husband_true');

    state = advanceScriptedConfrontation(state, 'choice_006', { caseConfig: case01, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(state.lastWifeAudioId).toBe('choice_006_wife');
    expect(state.lastHusbandAudioId).toBe('choice_006_husband_true');

    state = advanceScriptedConfrontation(state, 'choice_009', { caseConfig: case01, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(state.lastWifeAudioId).toBe('choice_009_wife');
    expect(state.lastHusbandAudioId).toBe('choice_009_husband_true');
    expect(state.choices.map(c => c.wifeAudioId)).toEqual(['choice_011_wife', 'choice_012_wife']);
    expect(state.choices.map(c => c.expectedHusbandAudioId)).toEqual(['choice_011_husband', 'choice_012_husband']);

    const resolved = advanceScriptedConfrontation(state, 'choice_012', { caseConfig: case01, knowledgeGraph: kg, activeEdges: allSmokingGuns });
    expect(resolved.lastWifeAudioId).toBe('choice_012_wife');
    expect(resolved.lastHusbandAudioId).toBe('choice_012_husband');
  });

  it('pauses character reveal during leading breath and mid-sentence silences via speech-envelope alignment', () => {
    const sampleRate = 1000;
    // 2.0s clip: 0.0-0.5s silence/breath, 0.5-1.0s phrase 1, 1.0-1.5s pause, 1.5-2.0s phrase 2.
    const samples = new Float32Array(2000);
    for (let i = 500; i < 1000; i += 1) samples[i] = 0.6 * Math.sin(i * 0.2);
    for (let i = 1500; i < 2000; i += 1) samples[i] = 0.6 * Math.sin(i * 0.2);

    const envelope = buildSpeechEnvelopeFromSamples(samples, sampleRate, 0.025);
    const text = 'Thịnh ơi, anh nói thật đi!';
    const table = buildTextProgressTable(text);
    const totalChars = table.chars.length;

    // Leading silence stays at 0 revealed chars.
    expect(getSpeechProgressAtTime(envelope, 0.4)).toBe(0);
    expect(computeRevealedCharCount(table, envelope, 0.4, 2.0)).toBe(0);

    // Mid-sentence pause holds steady between ~1.05s and ~1.45s.
    const atPauseStart = computeRevealedCharCount(table, envelope, 1.05, 2.0);
    const atPauseEnd = computeRevealedCharCount(table, envelope, 1.45, 2.0);
    expect(atPauseStart).toBeGreaterThan(0);
    expect(atPauseEnd).toBe(atPauseStart);

    // Reaches full string by end of audio.
    expect(computeRevealedCharCount(table, envelope, 1.99, 2.0)).toBe(totalChars);
  });

  it('aligns real Level 2 WAV files accurately across breath intros and comma pauses', () => {
    const introWav = decodePcm16MonoWav(
      join(process.cwd(), 'audio-masters/confrontation/level_02/l2_choice_001_wife.wav'),
    );
    const introEnv = buildSpeechEnvelopeFromSamples(introWav.samples, introWav.sampleRate);
    const introText = 'Thịnh, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?';
    const introTable = buildTextProgressTable(introText);

    // Around 0.55s-1.25s the voice pauses after "Thịnh,".
    const countAt055 = computeRevealedCharCount(introTable, introEnv, 0.55, introEnv.durationSec);
    const countAt125 = computeRevealedCharCount(introTable, introEnv, 1.25, introEnv.durationSec);
    expect(introTable.chars.slice(0, countAt055).join('')).toContain('Thịnh');
    expect(countAt125).toBe(countAt055);
    expect(
      computeRevealedCharCount(introTable, introEnv, introEnv.durationSec, introEnv.durationSec),
    ).toBe(introTable.chars.length);

    // Heavy breath intro on l2_choice_011_husband_true holds text at 0 chars during the opening breath.
    const breakdownWav = decodePcm16MonoWav(
      join(process.cwd(), 'audio-masters/confrontation/level_02/l2_choice_011_husband_true.wav'),
    );
    const breakdownEnv = buildSpeechEnvelopeFromSamples(breakdownWav.samples, breakdownWav.sampleRate);
    const breakdownText =
      'Vợ ơi anh sai rồi... anh thua lỗ coin không dám nói em, thấy chị Oanh chiều chuộng cho tiền dễ quá nên anh mờ mắt... anh chỉ muốn có tiền bù lỗ rồi mua yến sào cho em bầu thôi...';
    const breakdownTable = buildTextProgressTable(breakdownText);
    expect(computeRevealedCharCount(breakdownTable, breakdownEnv, 0.3, breakdownEnv.durationSec)).toBe(0);
    expect(
      computeRevealedCharCount(breakdownTable, breakdownEnv, breakdownEnv.durationSec, breakdownEnv.durationSec),
    ).toBe(breakdownTable.chars.length);

    // Newly added l2_choice_010_husband_false & l2_choice_011_husband_false align cleanly from start to end.
    for (const [dir, fileName, line] of [
      ['audio-masters/confrontation/level_02', 'l2_choice_010_husband_false.wav', 'Nó đùa câu cửa miệng \'cần ny 500 tỷ\' để nhờ anh với Bách Chut tư vấn mua laptop dưới 25 củ đấy. Em đọc cả đoạn chat nhóm đi!'],
      ['audio-masters/confrontation/level_02', 'l2_choice_011_husband_false.wav', 'Em bắt quay clip anh gửi hẳn video ở văn phòng tối om lúc 9 rưỡi rồi còn gì! Em không tin mắt mình nữa à?'],
      ['audio-masters/confrontation/level_01', 'choice_001_wife.wav', 'Thịnh, nếu tôi nói anh đang lừa dối tôi thêm 1 lần nữa, anh có cãi tới cùng không?'],
      ['audio-masters/confrontation/level_01', 'choice_009_husband_true.wav', 'Anh xin lỗi... không có họp nào cả. Anh đi ăn với Hương. Mới một tháng thôi, anh sai rồi...'],
      ['audio-masters/confrontation/level_01', 'choice_012_wife.wav', 'Chiều nay tôi đi khám... tôi có thai 6 tuần rồi. Vì con, tôi cho anh một lần này nữa. Chặn số \'Khoa BE\' ngay trước mặt tôi.'],
    ] as const) {
      const wav = decodePcm16MonoWav(join(process.cwd(), dir, fileName));
      const env = buildSpeechEnvelopeFromSamples(wav.samples, wav.sampleRate);
      const table = buildTextProgressTable(line);
      const mid = computeRevealedCharCount(table, env, env.durationSec * 0.5, env.durationSec);
      expect(mid).toBeGreaterThan(0);
      expect(mid).toBeLessThan(table.chars.length);
      expect(computeRevealedCharCount(table, env, env.durationSec, env.durationSec)).toBe(table.chars.length);
    }
  });

  it('builds smooth fallback speech envelopes when PCM is unavailable', () => {
    const env = buildEstimatedSpeechEnvelope('Anh nói đi, đừng chối nữa!', 4.0);
    expect(getSpeechProgressAtTime(env, 0)).toBe(0);
    expect(getSpeechProgressAtTime(env, 4.0)).toBe(1);
    expect(getSpeechProgressAtTime(env, 2.0)).toBeGreaterThan(0.2);
    expect(getSpeechProgressAtTime(env, 2.0)).toBeLessThan(0.8);
  });

  it('plays manifest clips via Web Audio, respects mute, skips missing clips without fetching, and handles suspended fallback', async () => {
    vi.useFakeTimers();

    const fetchCalls: string[] = [];
    const gainNode = {
      gain: { value: 1 },
      connect: vi.fn(),
    };
    let createdSource: {
      buffer: AudioBuffer | null;
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      onended: (() => void) | null;
    } | null = null;
    let fakeCtxTime = 0;
    let ctxState = 'running';

    const fakeCtx: AudioContextPort = {
      get state() { return ctxState; },
      get currentTime() { return fakeCtxTime; },
      destination: {} as AudioNode,
      resume: vi.fn(async () => { ctxState = 'running'; }),
      decodeAudioData: vi.fn(async () => ({
        duration: 2.5,
        sampleRate: 1000,
        getChannelData: () => new Float32Array(2500).fill(0.5),
      }) as unknown as AudioBuffer),
      createGain: () => gainNode as unknown as GainNode,
      createBufferSource: () => {
        createdSource = {
          buffer: null,
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null,
        };
        return createdSource as unknown as AudioBufferSourceNode;
      },
    };

    const player = new ConfrontationAudioPlayer({
      fetchFn: (async (url: RequestInfo | URL) => {
        const str = String(url);
        fetchCalls.push(str);
        if (str.endsWith('manifest.json')) {
          return {
            ok: true,
            json: async () => ({
              items: [
                {
                  id: 'l2_choice_001_wife',
                  file: 'l2_choice_001_wife.wav',
                  durationSec: 2.5,
                  speaker: 'wife',
                  choiceId: 'l2_choice_001',
                  variant: 'default',
                  sourceText: 'Thịnh ơi',
                },
              ],
            }),
          } as Response;
        }
        return {
          ok: true,
          arrayBuffer: async () => new ArrayBuffer(16),
        } as Response;
      }) as typeof fetch,
      createAudioContext: () => fakeCtx,
      createHtmlAudio: () => null as unknown as HtmlAudioPort,
      now: () => Date.now(),
    });

    await player.prefetchClips('case_02', ['l2_choice_001_wife', 'missing_clip_id']);
    expect(fetchCalls).toEqual([
      './audio/confrontation/level_02/manifest.json',
      './audio/confrontation/level_02/l2_choice_001_wife.wav',
    ]);

    // Missing clip returns null synchronously without making any HTTP request.
    const missing = player.playClip('case_02', 'missing_clip_id', 'fallback', {
      onEnded: vi.fn(),
    });
    expect(missing).toBeNull();
    expect(fetchCalls).toHaveLength(2);

    // Cached clip plays immediately; muting flips gain to 0; onended fires once.
    const onEnded = vi.fn();
    player.setMuted(true);
    const active = player.playClip('case_02', 'l2_choice_001_wife', 'Thịnh ơi', { onEnded });
    expect(active).not.toBeNull();
    expect(gainNode.gain.value).toBe(0);
    expect(createdSource!.start).toHaveBeenCalledTimes(1);

    player.setMuted(false);
    expect(gainNode.gain.value).toBe(1);
    fakeCtxTime = 1.25;
    expect(active!.getElapsedSec()).toBeCloseTo(1.25, 3);

    createdSource!.onended?.();
    expect(onEnded).toHaveBeenCalledTimes(1);

    // Suspended AudioContext promotes cleanly to wall-clock fallback and still invokes onEnded.
    ctxState = 'suspended';
    fakeCtx.resume = vi.fn(async () => {});
    const fallbackEnded = vi.fn();
    const suspendedPlayback = player.playClip('case_02', 'l2_choice_001_wife', 'Thịnh ơi', {
      onEnded: fallbackEnded,
    });
    expect(suspendedPlayback).not.toBeNull();
    await vi.advanceTimersByTimeAsync(2700);
    expect(fallbackEnded).toHaveBeenCalledTimes(1);
  });

  it('renders ConfrontationModal mute toggle with accessible target size and zero emojis or em dashes', () => {
    const case02 = loadCase('case_02');
    const session = createScriptedConfrontation({
      caseConfig: case02,
      knowledgeGraph: case02.knowledgeGraph,
      activeEdges: [],
      currentStrikes: 4,
    })!;

    const html = renderToStaticMarkup(
      createElement(ConfrontationModal, {
        isOpen: true,
        session,
        maxStrikes: 4,
        isMuted: true,
        onToggleMute: vi.fn(),
        onSelectChoice: vi.fn(),
        onContinueInvestigation: vi.fn(),
        onClose: vi.fn(),
      }),
    );

    expect(html).toContain('aria-label="Bật âm thanh"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('min-w-[44px] min-h-[44px]');
    expect(html).not.toMatch(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u);
    expect(html).not.toMatch(/[\u2014\u2013]/);
  });
});
