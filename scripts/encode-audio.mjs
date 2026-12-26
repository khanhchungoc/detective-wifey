/**
 * Converts voice recordings in audio-masters/ (WAV) to the small MP3 files the game ships in public/audio/,
 * and points each manifest.json at the MP3 files. MP3 plays in Safari and Chrome on every target device.
 * Usage: put new WAV files in audio-masters/<same folder>, then run `npm run audio:encode`.
 * Add a folder name to encode only that folder: `npm run audio:encode -- level_03`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mp3Encoder } from '@breezystack/lamejs';

const KBPS = 64;
const only = process.argv[2] ?? '';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const masters = path.join(root, 'audio-masters');
const shipped = path.join(root, 'public/audio');

/** Finds the format and sample data of a 16-bit PCM WAV file. */
function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`${file}: not a WAV file`);
  let format;
  for (let at = 12; at + 8 <= buf.length;) {
    const id = buf.toString('ascii', at, at + 4);
    const size = buf.readUInt32LE(at + 4);
    const body = at + 8;
    if (id === 'fmt ') {
      format = { codec: buf.readUInt16LE(body), channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    } else if (id === 'data') {
      if (format?.codec !== 1 || format.channels !== 1 || format.bits !== 16) throw new Error(`${file}: expected 16-bit mono PCM`);
      const count = Math.floor(Math.min(size, buf.length - body) / 2);
      const samples = new Int16Array(count);
      for (let i = 0; i < count; i += 1) samples[i] = buf.readInt16LE(body + i * 2);
      return { samples, rate: format.rate };
    }
    at = body + size + (size % 2);
  }
  throw new Error(`${file}: no audio data`);
}

function encode(file) {
  const { samples, rate } = readWav(file);
  const encoder = new Mp3Encoder(1, rate, KBPS);
  const chunks = [];
  for (let at = 0; at < samples.length; at += 1152) chunks.push(Buffer.from(encoder.encodeBuffer(samples.subarray(at, at + 1152))));
  chunks.push(Buffer.from(encoder.flush()));
  return Buffer.concat(chunks);
}

let count = 0;
for (const entry of fs.readdirSync(masters, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.wav')) continue;
  const folder = path.relative(masters, entry.parentPath);
  if (!folder.includes(only)) continue;
  const manifestPath = path.join(shipped, folder, 'manifest.json');
  if (!fs.existsSync(manifestPath)) continue;
  const id = entry.name.slice(0, -4);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const item = manifest.items.find(({ file }) => file.replace(/\.\w+$/, '') === id);
  if (!item) { process.stderr.write(`Skipped ${folder}/${entry.name}: not listed in manifest.json\n`); continue; }
  const mp3 = encode(path.join(entry.parentPath, entry.name));
  fs.writeFileSync(path.join(shipped, folder, `${id}.mp3`), mp3);
  item.file = `${id}.mp3`;
  item.bytes = mp3.length;
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  count += 1;
}
process.stdout.write(`Encoded ${count} clips.\n`);
