/**
 * Makes ElevenLabs voice clips for story lines that have no clip yet.
 * Default is a dry run with no network: `npm run audio:generate -- level_01`.
 * Add `--run` to generate, then run `npm run audio:encode`. See .agents/skills/generate-voice/SKILL.md.
 * Voice sheets: audio-masters/voice-profiles.json. The CLI reads a local .env file if one exists.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { substituteTokens } from '../src/data/cases/shared/resolveLevel.ts';
import gatherMore from '../src/shared/content/gatherMore.json' with { type: 'json' };

const API = 'https://api.elevenlabs.io';
const RATE = 24000; // Same as the existing masters.
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, data) => fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const subDirs = (dir, pattern) => fs.readdirSync(dir).filter((name) => pattern.test(name)).sort();

/** Every voiced line of every level, with the ids the game and the manifests use. */
export function deriveLines(root = repo) {
  const cases = path.join(root, 'src/data/cases');
  const lines = [];
  for (const husbandId of subDirs(cases, /^husband_/)) {
    const husband = readJson(path.join(cases, husbandId, 'master/husband.json'));
    for (const level of subDirs(path.join(cases, husbandId), /^level_/)) {
      const load = (name) => substituteTokens(readJson(path.join(cases, husbandId, level, name)), husband);
      const meta = load('meta.json');
      const script = load('confrontation.json');
      const add = (type, line) => lines.push({
        husbandId, level, type, caseId: meta.caseId, levelNumber: meta.levelNumber, folder: `${type}/${level}`, ...line,
      });
      for (const beat of meta.briefing?.introBeats ?? []) {
        add('intro', { id: beat.beatId, phase: 'intro', beatId: beat.beatId, speaker: beat.speakerRole, mood: beat.mood, sourceText: beat.line });
      }
      const talk = (choiceId, phase, suffix, speaker, variant, sourceText, mood) => {
        if (sourceText) add('confrontation', { id: `${choiceId}_${suffix}`, phase, choiceId, speaker, variant, mood, sourceText });
      };
      for (const c of script.opening ?? []) {
        talk(c.choiceId, 'opening', 'wife', 'wife', 'default', c.wifeLine);
        talk(c.choiceId, 'opening', 'husband', 'husband', 'default', c.husbandLine, c.husbandMood);
      }
      if (script.wrongSuspect) {
        const c = script.wrongSuspect;
        talk(c.choiceId, 'opening', 'wife', 'wife', 'wrong_suspect', c.wifeLine);
        talk(c.choiceId, 'opening', 'husband', 'husband', 'wrong_suspect', c.husbandLine, c.husbandMood);
      }
      for (const beat of script.beats ?? []) {
        for (const c of beat.choices) {
          talk(c.choiceId, beat.beatId, 'wife', 'wife', c.onTrue ? 'onTrue_lead' : 'red_herring', c.wifeLine);
          talk(c.choiceId, beat.beatId, 'wife_combined', 'wife', 'combined', c.combinedWifeLine);
          talk(c.choiceId, beat.beatId, 'wife_unverified', 'wife', 'unverified', c.unverifiedWifeLine);
          talk(c.choiceId, beat.beatId, 'wife_unlinked', 'wife', 'unlinked', c.unlinkedWifeLine);
          talk(c.choiceId, beat.beatId, 'husband_true', 'husband', 'onTrue', c.onTrue?.husbandLine, c.onTrue?.husbandMood);
          talk(c.choiceId, beat.beatId, 'husband_false', 'husband', 'onFalse', c.onFalse?.husbandLine, c.onFalse?.husbandMood);
          talk(c.choiceId, beat.beatId, 'husband_unlinked', 'husband', 'unlinked', c.unlinkedReply?.husbandLine, c.unlinkedReply?.husbandMood);
          talk(c.choiceId, beat.beatId, 'wife_bonus', 'wife', 'bonus', c.bonusReply?.wifeLine);
          talk(c.choiceId, beat.beatId, 'husband_bonus', 'husband', 'bonus', c.bonusReply?.husbandLine, c.bonusReply?.husbandMood);
          for (const d of c.deniedReplies ?? []) {
            talk(c.choiceId, beat.beatId, `wife_denied_${d.evidenceId}`, 'wife', 'denied', d.wifeLine);
            talk(c.choiceId, beat.beatId, `husband_denied_${d.evidenceId}`, 'husband', 'denied', d.husbandLine, d.husbandMood);
          }
        }
      }
      for (const c of script.ending ?? []) {
        talk(c.choiceId, 'ending', 'wife', 'wife', c.outcome, c.wifeLine);
        talk(c.choiceId, 'ending', 'husband', 'husband', c.outcome, c.husbandLine, c.husbandMood);
      }
    }
    // One pair for every level. shortcut: one husband only, give each husband a folder before a second one.
    for (const speaker of ['wife', 'husband']) {
      lines.push({
        husbandId, level: gatherMore.audioKey, type: 'confrontation', caseId: gatherMore.audioKey, levelNumber: 0,
        folder: `confrontation/${gatherMore.audioKey}`, id: `${gatherMore.choiceId}_${speaker}`, phase: 'beat',
        choiceId: gatherMore.choiceId, speaker, variant: 'default', sourceText: gatherMore[`${speaker}Line`],
        mood: speaker === 'husband' ? gatherMore.husbandMood : undefined,
      });
    }
  }
  return lines;
}

/**
 * Text sent to the voice model: pronunciation fixes, plus the persona's audio tag for the mood.
 * `delivery` is the voice sheet's own reading of one line (pauses and tags); it replaces the mood tag.
 */
export function spokenText(line, profile, pronunciation = {}, delivery) {
  let text = (delivery ?? line.sourceText).replace(/^"|"$/g, '');
  const words = Object.keys(pronunciation).sort((a, b) => b.length - a.length);
  if (words.length) {
    const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${escaped})(?![\\p{L}\\p{N}])`, 'gu'), (word) => pronunciation[word]);
  }
  const tag = !delivery && profile?.moodTags?.[line.mood];
  return tag ? `${tag} ${text}` : text;
}

const manifestFile = (root, folder) => path.join(root, 'public/audio', folder, 'manifest.json');

function loadManifest(root, line) {
  const file = manifestFile(root, line.folder);
  if (!fs.existsSync(file)) return null;
  const manifest = readJson(file);
  // Folders are named by level only, so two husbands must not share one.
  if (manifest.caseId !== line.caseId) throw new Error(`${file} belongs to ${manifest.caseId}, not ${line.caseId}`);
  return manifest;
}

/** Decides for each line: make, skip, outdated (report only) or blocked. */
export function plan({ root = repo, level, ids, replaceLegacy = false } = {}) {
  const profiles = readJson(path.join(root, 'audio-masters/voice-profiles.json'));
  const all = deriveLines(root);
  const unknown = (ids ?? []).filter((id) => !all.some((line) => line.id === id));
  if (unknown.length) throw new Error(`Unknown ids: ${unknown.join(', ')}`);
  return all
    .filter((line) => (!level || line.level === level) && (!ids || ids.includes(line.id)))
    .map((line) => {
      const profile = profiles[line.husbandId]?.[line.speaker];
      const item = loadManifest(root, line)?.items.find(({ id }) => id === line.id);
      const result = { ...line, profile, item, spokenText: spokenText(line, profile, profiles.pronunciation, profiles.delivery?.[line.level]?.[line.id]) };
      const is = (status, reason) => ({ ...result, status, reason });
      const named = Boolean(ids);
      if (item) {
        const eleven = item.provider === 'elevenlabs';
        const changed = item.sourceText !== line.sourceText;
        const outdated = eleven && profile?.voiceId && (item.voiceId !== profile.voiceId || item.model !== profile.model);
        // Naming an ElevenLabs clip remakes it, for example after a pronunciation fix.
        if (!changed && !outdated && !(eleven && named)) return is('skip', 'clip exists');
        if (!changed && !named) return is('outdated', 'voice or model changed, remake with --ids');
        if (changed && !eleven && !(replaceLegacy && named)) return is('blocked', 'text changed on a non-ElevenLabs clip, needs --replace-legacy with --ids');
      }
      if (!profile) return is('blocked', `no voice profile for ${line.husbandId}.${line.speaker}`);
      if (!profile.voiceId) return is('blocked', `empty voiceId for ${line.husbandId}.${line.speaker}`);
      return is('make');
    });
}

function wav(pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function call(fetchFn, env, url, body) {
  const headers = body ? { 'Content-Type': 'application/json' } : {};
  // Without the env key, the session proxy adds the header.
  if (env.ELEVENLABS_API_KEY) headers['xi-api-key'] = env.ELEVENLABS_API_KEY;
  const response = await fetchFn(`${API}${url}`, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) });
  if (!response.ok) throw new Error(`ElevenLabs ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response;
}

/** `moodSettings.<mood>` of the voice sheet overrides `voiceSettings` for lines with that mood. */
async function speak(fetchFn, env, voiceId, profile, text, mood) {
  const response = await call(fetchFn, env, `/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=pcm_${RATE}`, {
    text,
    model_id: profile.model,
    language_code: profile.languageCode,
    voice_settings: { ...profile.voiceSettings, ...profile.moodSettings?.[mood] },
    seed: profile.seed,
  });
  return Buffer.from(await response.arrayBuffer());
}

/** Writes the master WAV and its manifest item. */
function save(root, line, pcm, expectedClips) {
  const master = path.join(root, 'audio-masters', line.folder, `${line.id}.wav`);
  const file = manifestFile(root, line.folder);
  fs.mkdirSync(path.dirname(master), { recursive: true });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const audio = wav(pcm);
  fs.writeFileSync(master, audio);

  const manifest = loadManifest(root, line) ?? { caseId: line.caseId, levelNumber: line.levelNumber, voices: {}, items: [] };
  const { profile } = line;
  manifest.voices[line.speaker] ??= { id: profile.voiceId, name: profile.name };
  const index = manifest.items.findIndex(({ id }) => id === line.id);
  const old = manifest.items[index];
  const item = {
    id: line.id,
    file: `${line.id}.wav`,
    phase: line.phase,
    ...(line.type === 'intro' ? { beatId: line.beatId } : { choiceId: line.choiceId }),
    speaker: line.speaker,
    ...(line.type === 'intro' ? { mood: line.mood } : { variant: line.variant }),
    voiceId: profile.voiceId,
    model: profile.model,
    provider: 'elevenlabs',
    durationSec: Number((pcm.length / (RATE * 2)).toFixed(2)),
    bytes: audio.length,
    sourceText: line.sourceText,
    spokenText: line.spokenText,
    ...(old?.preSfxUrl ? { preSfxUrl: old.preSfxUrl } : {}),
  };
  if (index < 0) manifest.items.push(item);
  else manifest.items[index] = item;
  if (manifest.pendingClips) manifest.pendingClips = manifest.pendingClips.filter(({ id }) => id !== line.id);
  Object.assign(manifest, { generatedAt: new Date().toISOString(), totalClips: manifest.items.length, expectedClips });
  const { items, ...head } = manifest;
  writeJson(file, { ...head, items });
}

/** Finds the sheet named like `husband_01.wife`. */
function persona(root, key) {
  const file = path.join(root, 'audio-masters/voice-profiles.json');
  const profiles = readJson(file);
  const [husbandId, name] = key.split('.');
  const profile = profiles[husbandId]?.[name];
  if (!profile) throw new Error(`No voice sheet "${key}". Use a name like husband_01.wife`);
  return { file, profiles, profile, slug: `${husbandId}-${name}` };
}

const description = ({ gender, age, region, voiceDescription }) =>
  `Vietnamese ${gender}, ${age} years old, ${region} accent. ${voiceDescription}`;

function sampleFile(root, name, audio) {
  const file = path.join(root, 'voice-samples', name.replace(/[^\w.-]/g, ''));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, audio);
  return file;
}

/** Makes preview voices from the description. Costs credits and saves nothing to the account. */
async function design(fetchFn, env, root, key, log) {
  const { profile, slug } = persona(root, key);
  const { previews } = await (await call(fetchFn, env, '/v1/text-to-voice/design', {
    voice_description: description(profile),
    model_id: 'eleven_ttv_v3',
    text: profile.sampleText,
  })).json();
  for (const preview of previews) {
    const file = sampleFile(root, `${slug}-${preview.generated_voice_id}.mp3`, Buffer.from(preview.audio_base_64, 'base64'));
    log(`Preview ${preview.generated_voice_id}: ${file}`);
  }
}

async function saveVoice(fetchFn, env, root, key, generatedId, log) {
  const { file, profiles, profile } = persona(root, key);
  if (!generatedId) throw new Error('Use --save-voice husband_01.wife --generated <id>');
  if (profile.voiceId) throw new Error(`${key} already has a voiceId`);
  const voice = await (await call(fetchFn, env, '/v1/text-to-voice', {
    voice_name: profile.name,
    voice_description: description(profile),
    generated_voice_id: generatedId,
  })).json();
  profile.voiceId = voice.voice_id;
  writeJson(file, profiles);
  log(`Saved voice ${voice.voice_id} to ${key}`);
}

async function listVoices(fetchFn, env, log) {
  const mine = await (await call(fetchFn, env, '/v2/voices?page_size=100')).json();
  log('Account voices:');
  for (const v of mine.voices) log(`  ${v.voice_id}  ${v.name}  ${Object.values(v.labels ?? {}).join(', ')}`);
  const shared = await (await call(fetchFn, env, '/v1/shared-voices?language=vi&page_size=100')).json();
  log('Vietnamese voice library (add a voice to the account before use):');
  for (const v of shared.voices) log(`  ${v.voice_id}  ${v.name}  ${[v.gender, v.age, v.accent].filter(Boolean).join(', ')}`);
}

export async function main(argv, { root = repo, fetchFn = fetch, env = process.env, log = console.log } = {}) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      run: { type: 'boolean' },
      ids: { type: 'string' },
      'replace-legacy': { type: 'boolean' },
      voices: { type: 'boolean' },
      sample: { type: 'string' },
      voice: { type: 'string' },
      design: { type: 'string' },
      'save-voice': { type: 'string' },
      generated: { type: 'string' },
    },
  });
  if (values.voices) { await listVoices(fetchFn, env, log); return 0; }
  if (values.design) { await design(fetchFn, env, root, values.design, log); return 0; }
  if (values['save-voice']) { await saveVoice(fetchFn, env, root, values['save-voice'], values.generated, log); return 0; }
  if (values.sample) {
    const { profiles, profile, slug } = persona(root, values.sample);
    if (!values.voice) throw new Error('Use --sample husband_01.wife --voice <voiceId>');
    const line = { sourceText: profile.sampleText };
    const pcm = await speak(fetchFn, env, values.voice, profile, spokenText(line, profile, profiles.pronunciation));
    log(`Sample: ${sampleFile(root, `${slug}-${values.voice}.wav`, wav(pcm))}`);
    return 0;
  }

  const [level] = positionals;
  if (level && level !== gatherMore.audioKey && !/^level_\d\d$/.test(level)) throw new Error(`Level must look like level_01, not "${level}"`);
  if (values['replace-legacy'] && !values.ids) throw new Error('--replace-legacy needs --ids');
  const ids = values.ids?.split(',').map((id) => id.trim()).filter(Boolean);
  const lines = plan({ root, level, ids, replaceLegacy: values['replace-legacy'] });
  const of = (status) => lines.filter((line) => line.status === status);
  const chars = (list) => list.reduce((sum, line) => sum + line.spokenText.length, 0);
  for (const status of ['make', 'outdated', 'blocked']) {
    for (const line of of(status)) {
      log(`${status.toUpperCase()} ${line.level} ${line.id} [${line.speaker}]${line.reason ? ` (${line.reason})` : ''}\n  ${line.spokenText}`);
    }
  }
  log(`Make: ${of('make').length} lines, ${chars(of('make'))} characters. Skipped: ${of('skip').length}. Outdated: ${of('outdated').length}. Blocked: ${of('blocked').length} lines, ${chars(of('blocked'))} characters.`);
  if (!values.run) { log('Dry run. Add --run to generate.'); return 0; }

  const derived = deriveLines(root);
  const make = of('make');
  for (const line of make) {
    const pcm = await speak(fetchFn, env, line.profile.voiceId, line.profile, line.spokenText, line.mood);
    save(root, line, pcm, derived.filter(({ folder }) => folder === line.folder).length);
    log(`Saved ${line.folder}/${line.id}`);
  }
  if (make.length) log('Next: npm run audio:encode');
  return of('blocked').length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const envFile = path.join(repo, '.env');
  if (process.loadEnvFile && fs.existsSync(envFile)) process.loadEnvFile(envFile);
  const online = argv.some((arg) => /^--(run|voices|sample|design|save-voice)\b/.test(arg));
  // Node reads NODE_USE_ENV_PROXY only at start, so restart once behind a proxy. Works on every OS.
  if (online && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
    const child = spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
      stdio: 'inherit',
      env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
    });
    process.exitCode = child.status ?? 1;
  } else {
    main(argv).then(
      (code) => { process.exitCode = code; },
      (error) => { console.error(error.message); process.exitCode = 1; },
    );
  }
}
