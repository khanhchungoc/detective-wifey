/**
 * Fails when a build breaks the performance standard. Run after `npm run build`.
 * The limits here are the single source of truth. The reasons are in
 * .agent-artifacts/project-knowledge-base/solution-context/architecture/performance-standard.md
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1024;
const LIMITS = {
  startScriptsGzip: 310 * KB,
  startStylesGzip: 32 * KB,
  lazyScriptGzip: 60 * KB,
  image: 400 * KB,
  audioClip: 300 * KB,
  video: 1000 * KB,
  offlineDownload: 14 * KB * KB,
};

const list = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => path.join(entry.parentPath, entry.name).replaceAll('\\', '/'));
const size = file => fs.statSync(file).size;
const gzip = file => gzipSync(fs.readFileSync(file)).length;
const kb = bytes => `${Math.round(bytes / KB)} KB`;
const built = list('dist');
const html = fs.readFileSync('dist/index.html', 'utf8');
const startFiles = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.(?:js|css))"/g)].map(match => `dist/${match[1]}`);

function assertEach(files, limit, measure = size) {
  const over = files.filter(file => measure(file) > limit).map(file => `${file} is ${kb(measure(file))}, limit ${kb(limit)}`);
  assert.deepEqual(over, []);
}

test('files needed for the first screen stay small', () => {
  const total = ext => startFiles.filter(file => file.endsWith(ext)).reduce((sum, file) => sum + gzip(file), 0);
  assert.ok(total('.js') > 0, 'no start script found in dist/index.html');
  assert.ok(total('.js') <= LIMITS.startScriptsGzip, `start scripts are ${kb(total('.js'))} compressed, limit ${kb(LIMITS.startScriptsGzip)}`);
  assert.ok(total('.css') <= LIMITS.startStylesGzip, `start styles are ${kb(total('.css'))} compressed, limit ${kb(LIMITS.startStylesGzip)}`);
});

test('each on-demand script stays small', () => {
  assertEach(built.filter(file => file.endsWith('.js') && file !== 'dist/sw.js' && !startFiles.includes(file)), LIMITS.lazyScriptGzip, gzip);
});

test('each picture, voice clip and video stays small', () => {
  assertEach(built.filter(file => /\.(webp|jpe?g|png|avif|svg)$/.test(file)), LIMITS.image);
  assertEach(built.filter(file => /\.(mp3|ogg|m4a)$/.test(file)), LIMITS.audioClip);
  assertEach(built.filter(file => /\.(mp4|webm)$/.test(file)), LIMITS.video);
});

test('raw audio is never shipped', () => {
  assert.deepEqual(built.filter(file => file.endsWith('.wav')), [], 'move WAV files to audio-masters/ and run `npm run audio:encode`');
});

test('the full offline download stays small', () => {
  const total = built.filter(file => !/\.(map|woff)$/.test(file)).reduce((sum, file) => sum + size(file), 0);
  assert.ok(total <= LIMITS.offlineDownload, `offline download is ${kb(total)}, limit ${kb(LIMITS.offlineDownload)}`);
});

const sources = list('src').filter(file => /\.(tsx|ts|css)$/.test(file) && !/\.test\.tsx?$/.test(file));
const linesMatching = isBad => sources.flatMap(file => fs.readFileSync(file, 'utf8').split('\n')
  .flatMap((line, index) => (isBad(line) ? [`${file}:${index + 1}`] : [])));

test('no blur behind a surface that is at least 85% opaque', () => {
  assert.deepEqual(linesMatching(line => line.includes('backdrop-blur')
    && /(?<![:\w-])bg-(?:\[#\w+\]|[a-z]+(?:-[a-z]+)*(?:-\d+)?)\/(?:8[5-9]|9\d)\b/.test(line)), []);
});

test('transitions name compositor-friendly properties', () => {
  // The receipt sheet is one known exception: a single tap resizes it, and its content must reflow.
  const allowed = ['src/apps/ride-hailing/components/RideTripDetailView.tsx', 'src/features/wife-notebook/components/ConfrontationConfirmModal.tsx'];
  assert.deepEqual(linesMatching(line => /transition-\[[^\]]*(?:width|height|top|left|right|bottom|margin|padding)/.test(line))
    .filter(hit => !allowed.some(file => hit.startsWith(file))), []);
});
