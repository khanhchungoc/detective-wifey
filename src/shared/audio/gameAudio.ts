/**
 * Background music and sound effects. Nothing is fetched or created before the first tap,
 * which iOS needs to allow sound. Voice clips stay in speechAudioPlayer.
 */
import { subscribeSpeechActivity } from './speechAudioPlayer';

const SFX = {
  accusation: 0.8,
  click: 0.2,
  keypad: 0.5,
  lose: 0.8,
  message: 0.7,
  star: 0.8,
  unlock: 1,
  win: 0.8,
  wrong: 0.8,
} as const;

export type GameSfx = keyof typeof SFX;
export type MusicTrack = 'menu' | 'showdown';

/** Seconds. Must match scripts/encode-game-audio.mjs. */
const MUSIC_LOOP = { pad: 0.25, length: 28 };
const MUSIC_VOLUME = 0.3;
const DUCKED_VOLUME = 0.09;
const FADE_SEC = 0.4;
/** A sound that arrives this late no longer belongs to its moment. */
const LATE_LIMIT_MS = 1500;
const DUCKING_SFX: readonly GameSfx[] = ['accusation', 'lose', 'win'];
const WARM_SFX: readonly GameSfx[] = ['click', 'keypad'];

let context: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let muted = false;
let speaking = false;
let music: { track: MusicTrack; source: AudioBufferSourceNode; gain: GainNode } | null = null;
let loadingTrack: MusicTrack | null = null;
const musicRequests = new Set<{ track: MusicTrack }>();
const stingers = new Set<object>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();

function load(path: string): Promise<AudioBuffer | null> {
  const ctx = context;
  if (!ctx) return Promise.resolve(null);
  let buffer = buffers.get(path);
  if (!buffer) {
    buffer = fetch(`./audio/${path}.mp3`)
      .then(response => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(path))))
      .then(data => ctx.decodeAudioData(data))
      .catch(() => {
        buffers.delete(path);
        return null;
      });
    buffers.set(path, buffer);
  }
  return buffer;
}

/** The showdown theme wins over the menu theme when both screens ask. */
function wantedTrack(): MusicTrack | null {
  if (muted) return null;
  const tracks = [...musicRequests].map(request => request.track);
  return tracks.includes('showdown') ? 'showdown' : tracks[0] ?? null;
}

function duck() {
  if (!context || !musicGain) return;
  const volume = speaking || stingers.size > 0 ? DUCKED_VOLUME : MUSIC_VOLUME;
  musicGain.gain.setTargetAtTime(volume, context.currentTime, 0.12);
}

function syncMusic() {
  const ctx = context;
  if (!ctx || !musicGain) return;
  const track = wantedTrack();
  if (music && music.track !== track) {
    music.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_SEC / 4);
    music.source.stop(ctx.currentTime + FADE_SEC);
    music = null;
  }
  if (!track || music || loadingTrack === track) return;
  loadingTrack = track;
  void load(`music/${track}`).then(buffer => {
    if (loadingTrack === track) loadingTrack = null;
    if (!buffer || music || wantedTrack() !== track || !musicGain) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = MUSIC_LOOP.pad;
    source.loopEnd = MUSIC_LOOP.pad + MUSIC_LOOP.length;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_SEC);
    source.connect(gain).connect(musicGain);
    source.start(0, MUSIC_LOOP.pad);
    music = { track, source, gain };
  });
}

/** Call from a tap or key handler. */
function unlock() {
  if (!context) {
    const win = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = win.AudioContext ?? win.webkitAudioContext;
    if (!Ctor) return;
    try {
      context = new Ctor();
    } catch {
      return;
    }
    master = context.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(context.destination);
    musicGain = context.createGain();
    musicGain.gain.value = speaking ? DUCKED_VOLUME : MUSIC_VOLUME;
    musicGain.connect(master);
    if (!muted) WARM_SFX.forEach(name => void load(`sfx/${name}`));
    syncMusic();
  }
  if (context.state !== 'running' && !document.hidden) void context.resume().catch(() => {});
}

/** Plays one effect. The returned function stops it, or cancels it if it has not started. */
export function playSfx(name: GameSfx, delayMs = 0): () => void {
  const ctx = context;
  if (!ctx || !master || muted || document.hidden) return () => {};
  const output = master;
  const requestedAt = Date.now();
  const handle = {};
  let source: AudioBufferSourceNode | null = null;
  let stopped = false;
  const done = () => {
    if (stingers.delete(handle)) duck();
  };
  if (DUCKING_SFX.includes(name)) {
    stingers.add(handle);
    duck();
  }
  void load(`sfx/${name}`).then(buffer => {
    const waited = Date.now() - requestedAt;
    if (stopped || !buffer || waited > delayMs + LATE_LIMIT_MS) return done();
    source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = SFX[name];
    source.connect(gain).connect(output);
    source.onended = done;
    source.start(ctx.currentTime + Math.max(0, delayMs - waited) / 1000);
  });
  return () => {
    stopped = true;
    source?.stop();
    done();
  };
}

export function preloadSfx(...names: GameSfx[]) {
  if (!muted) names.forEach(name => void load(`sfx/${name}`));
}

/** Keeps a theme playing until the returned function is called. */
export function requestMusic(track: MusicTrack): () => void {
  const request = { track };
  musicRequests.add(request);
  syncMusic();
  return () => {
    musicRequests.delete(request);
    syncMusic();
  };
}

export function setGameAudioMuted(next: boolean) {
  muted = next;
  if (master) master.gain.value = next ? 0 : 1;
  syncMusic();
}

/**
 * Unlocks sound on the first tap, pauses it while the page is hidden, and plays the click for buttons
 * inside a `data-ui-click` area (game menus, popups, showdown). `data-ui-click="off"` opts a button out.
 */
export function installGameAudio(): () => void {
  const onClick = (event: Event) => {
    unlock();
    const button = event.target instanceof Element ? event.target.closest('button, [role="button"]') : null;
    const area = button?.closest('[data-ui-click]');
    if (area && area.getAttribute('data-ui-click') !== 'off') playSfx('click');
  };
  const onVisibility = () => {
    if (!context) return;
    void (document.hidden ? context.suspend() : context.resume()).catch(() => {});
  };
  const unlockEvents = ['pointerup', 'touchend', 'keydown'] as const;
  unlockEvents.forEach(type => document.addEventListener(type, unlock, true));
  document.addEventListener('click', onClick, true);
  document.addEventListener('visibilitychange', onVisibility);
  const unsubscribe = subscribeSpeechActivity(active => {
    speaking = active;
    duck();
  });
  return () => {
    unlockEvents.forEach(type => document.removeEventListener(type, unlock, true));
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('visibilitychange', onVisibility);
    unsubscribe();
  };
}
