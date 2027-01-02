import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { deriveLines, main, plan } from './generate-voice.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const noFetch = () => assert.fail('network call');
const quiet = () => {};

/** Copy of the data the script reads, so no test writes into the repository. */
function sandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const entry of ['src/data/cases', 'public/audio', 'audio-masters/voice-profiles.json']) {
    fs.cpSync(path.join(repo, entry), path.join(root, entry), { recursive: true, filter: (from) => !from.endsWith('.mp3') });
  }
  // The tests below start from a level without clips.
  for (const type of ['intro', 'confrontation']) fs.rmSync(path.join(root, 'public/audio', type, 'level_00'), { recursive: true, force: true });
  return root;
}

function edit(root, file, change) {
  const data = readJson(path.join(root, file));
  change(data);
  fs.writeFileSync(path.join(root, file), JSON.stringify(data));
}

test('every line has a matching clip or is listed as pending', () => {
  const lines = new Map(deriveLines().map((line) => [`${line.folder}/${line.id}`, line]));
  for (const type of ['intro', 'confrontation']) {
    for (const level of fs.readdirSync(path.join(repo, 'public/audio', type))) {
      const { items, pendingClips = [] } = readJson(path.join(repo, 'public/audio', type, level, 'manifest.json'));
      for (const item of [...items, ...pendingClips]) {
        const key = `${type}/${level}/${item.id}`;
        const line = lines.get(key);
        assert.ok(line, item.id);
        for (const field of ['phase', 'speaker', 'sourceText', 'choiceId', 'variant', 'beatId', 'mood']) {
          if (item[field] !== undefined) assert.equal(line[field], item[field], `${item.id} ${field}`);
        }
        lines.delete(key);
      }
    }
  }
  assert.deepEqual([...lines.values()].filter(({ folder }) => fs.existsSync(path.join(repo, 'public/audio', folder))).map(({ id }) => id), []);
});

test('dry run makes no network call and skips existing clips', async () => {
  assert.equal(await main([], { fetchFn: noFetch, log: quiet }), 0);
  const pending = readJson(path.join(repo, 'public/audio/confrontation/level_01/manifest.json')).pendingClips.map(({ id }) => id);
  const todo = plan({ level: 'level_01' }).filter((line) => line.status !== 'skip').map(({ id }) => id);
  assert.deepEqual(todo.sort(), pending.sort());
});

test('changed legacy line is blocked until --replace-legacy with --ids', (t) => {
  const root = sandbox(t);
  edit(root, 'public/audio/intro/level_01/manifest.json', (m) => { m.items[0].sourceText = 'old'; delete m.items[0].provider; });
  edit(root, 'audio-masters/voice-profiles.json', (p) => { p.husband_01.husband.voiceId = 'v1'; });
  const status = (options) => plan({ root, ...options }).find((line) => line.id === 'intro_l1_1').status;
  assert.equal(status(), 'blocked');
  assert.equal(status({ replaceLegacy: true }), 'blocked');
  assert.equal(status({ ids: ['intro_l1_1'] }), 'blocked');
  assert.equal(status({ ids: ['intro_l1_1'], replaceLegacy: true }), 'make');
});

test('unknown persona is blocked and gets no audio', async (t) => {
  const root = sandbox(t);
  edit(root, 'src/data/cases/husband_01/level_00/meta.json', (m) => { m.briefing.introBeats[0].speakerRole = 'boss'; });
  const line = plan({ root }).find((entry) => entry.id === 'intro_l0_1');
  assert.equal(line.status, 'blocked');
  assert.match(line.reason, /no voice profile/);
  assert.equal(await main(['--run', '--ids', 'intro_l0_1'], { root, fetchFn: noFetch, log: quiet }), 1);
});

test('--run writes a WAV master and a manifest item', async (t) => {
  const root = sandbox(t);
  edit(root, 'audio-masters/voice-profiles.json', (p) => { p.husband_01.husband.voiceId = 'v1'; });
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, ...init });
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(48000) };
  };
  assert.equal(await main(['--run', '--ids', 'intro_l0_1'], { root, fetchFn, env: {}, log: quiet }), 0);
  assert.match(calls[0].url, /text-to-speech\/v1\?output_format=pcm_24000$/);
  assert.equal(calls[0].headers['xi-api-key'], undefined);
  assert.equal(JSON.parse(calls[0].body).language_code, 'vi');

  const wav = fs.readFileSync(path.join(root, 'audio-masters/intro/level_00/intro_l0_1.wav'));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.length, 48044);
  const manifest = readJson(path.join(root, 'public/audio/intro/level_00/manifest.json'));
  assert.equal(manifest.totalClips, 1);
  assert.equal(manifest.expectedClips, 4);
  assert.deepEqual(
    [manifest.items[0].file, manifest.items[0].provider, manifest.items[0].durationSec, manifest.items[0].mood],
    ['intro_l0_1.wav', 'elevenlabs', 1, 'confident'],
  );
  // A later run keeps the clip. Naming it remakes it.
  assert.equal(plan({ root, level: 'level_00' }).find(({ id }) => id === 'intro_l0_1').status, 'skip');
  assert.equal(plan({ root, ids: ['intro_l0_1'] })[0].status, 'make');
});

test('--run takes a new clip off the pending list', async (t) => {
  const root = sandbox(t);
  const file = 'public/audio/confrontation/level_01/manifest.json';
  const id = 'choice_009_husband_denied_evidence_meeting_cancelled';
  edit(root, file, (m) => { m.pendingClips = [{ id }, { id: 'other' }]; m.items = m.items.filter((item) => item.id !== id); });
  edit(root, 'audio-masters/voice-profiles.json', (p) => { p.husband_01.husband.voiceId = 'v1'; });
  const fetchFn = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(48000) });
  assert.equal(await main(['--run', '--ids', id], { root, fetchFn, env: {}, log: quiet }), 0);
  const manifest = readJson(path.join(root, file));
  assert.deepEqual(manifest.pendingClips, [{ id: 'other' }]);
  assert.ok(manifest.items.some((item) => item.id === id));
});

test('--design writes previews and --save-voice stores the new voiceId once', async (t) => {
  const root = sandbox(t);
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const data = url.endsWith('/design')
      ? { previews: [{ generated_voice_id: 'gen1', audio_base_64: Buffer.from('mp3').toString('base64') }] }
      : { voice_id: 'v9' };
    return { ok: true, json: async () => data };
  };
  const options = { root, fetchFn, env: {}, log: quiet };
  await main(['--design', 'husband_01.mom'], options);
  assert.match(calls[0].body.voice_description, /^Vietnamese female, 56 years old, Nam Định accent\./);
  assert.equal(fs.readFileSync(path.join(root, 'voice-samples/husband_01-mom-gen1.mp3'), 'utf8'), 'mp3');

  const save = ['--save-voice', 'husband_01.mom', '--generated', 'gen1'];
  await main(save, options);
  assert.equal(calls[1].body.generated_voice_id, 'gen1');
  assert.equal(readJson(path.join(root, 'audio-masters/voice-profiles.json')).husband_01.mom.voiceId, 'v9');
  await assert.rejects(main(save, options), /already has a voiceId/);
  assert.equal(calls.length, 2);
});

test('voice sheets fit the design text limits', () => {
  for (const profile of Object.values(readJson(path.join(repo, 'audio-masters/voice-profiles.json')).husband_01)) {
    assert.ok(profile.sampleText.length >= 100 && profile.sampleText.length <= 1000, profile.name);
  }
});

test('level 0 board-dependent lines get their own clip ids', () => {
  const ids = new Set(deriveLines().filter(({ level }) => level === 'level_00').map(({ id }) => id));
  for (const id of ['choice_l0_03_husband_unlinked', 'choice_l0_05_wife_bonus', 'choice_l0_05_husband_bonus',
    'choice_l0_08_wife', 'choice_l0_08_husband']) assert.ok(ids.has(id), id);
});

test('delivery text reads the same words as the story line', () => {
  const words = (text) => text.replace(/\[[^\]]*\]/g, '').match(/[\p{L}\p{N}]+/gu).join(' ').toLowerCase();
  const { delivery } = readJson(path.join(repo, 'audio-masters/voice-profiles.json'));
  const lines = deriveLines();
  for (const [level, texts] of Object.entries(delivery)) {
    for (const [id, text] of Object.entries(texts)) {
      const line = lines.find((entry) => entry.level === level && entry.id === id);
      assert.ok(line, id);
      assert.equal(words(text), words(line.sourceText), id);
    }
  }
});

test('moodSettings override voiceSettings only for that mood and keep clips current', async (t) => {
  const root = sandbox(t);
  edit(root, 'audio-masters/voice-profiles.json', (p) => {
    p.husband_01.husband.voiceSettings = { stability: 0.5, speed: 1 };
    p.husband_01.husband.moodSettings = { broken: { stability: 0 } };
  });
  assert.deepEqual(plan({ root }).filter(({ status }) => status === 'outdated'), plan().filter(({ status }) => status === 'outdated'));
  const settings = [];
  const fetchFn = async (url, init) => {
    settings.push(JSON.parse(init.body).voice_settings);
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(48000) };
  };
  const options = { root, fetchFn, env: {}, log: quiet };
  await main(['--run', '--ids', 'choice_009_husband_true'], options);
  await main(['--run', '--ids', 'intro_l0_1'], options);
  assert.deepEqual(settings, [{ stability: 0, speed: 1 }, { stability: 0.5, speed: 1 }]);
});
