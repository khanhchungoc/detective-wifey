/**
 * Builds the music and sound effects the game ships in public/audio/ from audio-masters/. Needs ffmpeg.
 * Run `npm run audio:encode-game` after you replace a master.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'game-audio-'));
// Loop lengths and PAD_SEC must match MUSIC_LOOP_LENGTH and MUSIC_LOOP_PAD in src/shared/audio/gameAudio.ts.
// A master must be at least loop + fade seconds long. Audio after that is dropped.
const MUSIC = {
  menu: { loop: 6.5, fade: 1.2 },
  lock: { loop: 28, fade: 1.5 },
  showdown: { loop: 28, fade: 1.5 },
  drumroll: { loop: 6, fade: 0.4, boost: { db: 16.5, limit: 0.82, phone: true } },
};
const PAD_SEC = 0.25;

/**
 * Phone speakers drop deep bass. Lift 150 Hz to 3 kHz, compress, then soft-clip, so a low sound gets
 * harmonics that a phone can play.
 */
const PHONE_TONE = 'highpass=f=50,equalizer=f=220:t=q:w=1:g=5,equalizer=f=600:t=q:w=0.9:g=7,'
  + 'equalizer=f=1800:t=q:w=0.9:g=5,acompressor=threshold=-20dB:ratio=3:attack=10:release=200';

const ffmpeg = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);

/** Mono first, so the loudness measured is the loudness shipped. */
const MONO = 'aformat=channel_layouts=mono';

/** Effects that must stand out. The extra gain is pressed into the limiter, which makes them louder, not clipped. */
const SFX_BOOST = {
  sense: { db: 15, limit: 0.89 },
  verdict: { db: 16, limit: 0.82, phone: true },
  // These are set to sit at the level of the voice lines.
  accusation: { db: -0.7, fadeIn: true },
  folder: { db: 9 },
  lock_open_01: { db: 9 },
  message: { db: 4.4 },
  win: { db: 1.2 },
  wrong: { db: 0.8 },
};

/** For a master that starts at full level, which sounds like its start is missing. */
const FADE_IN = 'afade=t=in:d=0.12:curve=qsin,adelay=60';

/** Gain to one loudness for all files, with a peak limiter so loud parts cannot clip. */
function levelTo(file, lufs, { db = 0, limit = 0.84, phone = false, fadeIn = false } = {}) {
  const report = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `${MONO},ebur128`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const measured = Number([...report.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]);
  if (!Number.isFinite(measured)) throw new Error(`${file}: loudness not measured`);
  const gain = `volume=${(lufs - measured + db).toFixed(1)}dB`;
  const level = phone ? `${PHONE_TONE},${gain},asoftclip=type=tanh` : gain;
  return `${MONO},${level},alimiter=limit=${limit}:level=false${fadeIn ? `,${FADE_IN}` : ''}`;
}

function masters(kind) {
  fs.mkdirSync(path.join(root, 'public/audio', kind), { recursive: true });
  return fs.readdirSync(path.join(root, 'audio-masters', kind)).map(name => ({
    input: path.join(root, 'audio-masters', kind, name),
    output: path.join(root, 'public/audio', kind, `${path.parse(name).name}.mp3`),
  }));
}

const mp3 = bitrate => ['-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', bitrate, '-map_metadata', '-1'];

for (const { input, output } of masters('sfx')) ffmpeg(['-i', input, '-af', levelTo(input, -16, SFX_BOOST[path.parse(input).name]), ...mp3('96k'), output]);

for (const { input, output } of masters('music')) {
  // Cross-fade the tail into the head, so the last sample leads into the first.
  const loop = path.join(tmp, 'loop.wav');
  const { loop: LOOP_SEC, fade: FADE_SEC, boost } = MUSIC[path.parse(input).name];
  ffmpeg(['-i', input, '-filter_complex', `[0]${levelTo(input, -18, boost)},asplit=3[a][b][c];`
    + `[a]atrim=${LOOP_SEC}:${LOOP_SEC + FADE_SEC},asetpts=PTS-STARTPTS[tail];`
    + `[b]atrim=0:${FADE_SEC}[head];[c]atrim=${FADE_SEC}:${LOOP_SEC},asetpts=PTS-STARTPTS[body];`
    + `[tail]afade=t=out:d=${FADE_SEC}:curve=qsin[out];[head]afade=t=in:d=${FADE_SEC}:curve=qsin[in];`
    + `[out][in]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.84:level=false[joint];[joint][body]concat=n=2:v=0:a=1`, loop]);
  // Padding repeats the loop, so the player can skip the silence that MP3 adds at both ends.
  ffmpeg(['-i', loop, '-filter_complex', `[0]asplit=3[a][b][c];[a]atrim=${LOOP_SEC - PAD_SEC},asetpts=PTS-STARTPTS[pre];`
    + `[c]atrim=0:${PAD_SEC}[post];[pre][b][post]concat=n=3:v=0:a=1`, ...mp3('64k'), output]);
}

fs.rmSync(tmp, { recursive: true, force: true });
