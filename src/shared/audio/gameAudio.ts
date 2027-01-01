/**
 * Background music and sound effects. Nothing is fetched or created before the first tap,
 * which iOS needs to allow sound. Voice clips stay in speechAudioPlayer.
 */
import { subscribeSpeechActivity } from './speechAudioPlayer';

const SFX = {
  accusation: 0.8,
  click: 0.5,
  folder: 0.8,
  keypad: 0.5,
  lose: 0.8,
  message: 0.7,
  sense: 1,
  star: 0.8,
  unlock: 1,
  verdict: 1,
  win: 0.8,
  wrong: 0.8,
} as const;

export type GameSfx = keyof typeof SFX;
export type MusicTrack = 'menu' | 'lock' | 'showdown' | 'drumroll';

/** Seconds. Must match scripts/encode-game-audio.mjs. */
const MUSIC_LOOP_PAD = 0.25;
const MUSIC_LOOP_LENGTH: Record<MusicTrack, number> = { menu: 6.5, lock: 28, showdown: 28, drumroll: 6 };
const MUSIC_VOLUME: Record<MusicTrack, number> = { menu: 0.6, lock: 0.6, showdown: 0.3, drumroll: 1 };
/** Share of the music volume that stays while a voice or a stinger plays. */
const DUCK_RATIO = 0.15;
/** Share of the theme volume that stays on the phone. The showdown theme is not softened. */
const SOFT_RATIO = 0.4;
const FADE_SEC = 0.4;
/** The drumroll stops short, so the hit that ends it lands alone. */
const CUT_SEC = 0.05;
/** A sound that arrives this late no longer belongs to its moment. */
const LATE_LIMIT_MS = 1500;
const DUCKING_SFX: readonly GameSfx[] = ['accusation', 'lose', 'sense', 'verdict', 'win'];
const WARM_SFX: readonly GameSfx[] = ['click', 'folder', 'keypad', 'sense'];

let context: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let muted = false;
let speaking = false;
let soft = false;
let sfxRequests = 0;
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

/** The drumroll wins over the showdown theme, which wins over the menu theme. */
function wantedTrack(): MusicTrack | null {
  if (muted) return null;
  const tracks = [...musicRequests].map(request => request.track);
  return (['drumroll', 'showdown'] as const).find(track => tracks.includes(track)) ?? tracks[0] ?? null;
}

function duck() {
  if (!context || !musicGain) return;
  const busy = speaking || stingers.size > 0 ? DUCK_RATIO : 1;
  const volume = soft && wantedTrack() !== 'showdown' ? busy * SOFT_RATIO : busy;
  musicGain.gain.setTargetAtTime(volume, context.currentTime, 0.12);
}

function stopMusic(seconds: number) {
  if (!context || !music) return;
  const { gain, source } = music;
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + seconds);
  source.stop(now + seconds);
  music = null;
}

function syncMusic() {
  const ctx = context;
  if (!ctx || !musicGain) return;
  const track = wantedTrack();
  duck();
  if (music && music.track !== track) stopMusic(music.track === 'drumroll' ? CUT_SEC : FADE_SEC);
  if (!track || music || loadingTrack === track) return;
  loadingTrack = track;
  void load(`music/${track}`).then(buffer => {
    if (loadingTrack === track) loadingTrack = null;
    if (!buffer || music || wantedTrack() !== track || !musicGain) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = MUSIC_LOOP_PAD;
    source.loopEnd = MUSIC_LOOP_PAD + MUSIC_LOOP_LENGTH[track];
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(MUSIC_VOLUME[track], ctx.currentTime + FADE_SEC);
    source.connect(gain).connect(musicGain);
    source.start(0, MUSIC_LOOP_PAD);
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
    musicGain.gain.value = speaking ? DUCK_RATIO : 1;
    musicGain.connect(master);
    if (!muted) WARM_SFX.forEach(name => void load(`sfx/${name}`));
    syncMusic();
  }
  if (context.state !== 'running' && !document.hidden) void context.resume().catch(() => {});
}

/** Plays one effect. The returned function stops it, or cancels it if it has not started. */
export function playSfx(name: GameSfx, delayMs = 0): () => void {
  sfxRequests += 1;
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

export function preloadMusic(track: MusicTrack) {
  if (!muted) void load(`music/${track}`);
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

/** Keeps the music low, as under a voice, until the returned function is called. */
export function holdMusicLow(): () => void {
  const handle = {};
  stingers.add(handle);
  duck();
  return () => {
    if (stingers.delete(handle)) duck();
  };
}

/** Turns the theme down while the player is on the phone. */
export function setMusicSoft(next: boolean) {
  soft = next;
  duck();
}

export function setGameAudioMuted(next: boolean) {
  muted = next;
  if (master) master.gain.value = next ? 0 : 1;
  syncMusic();
}

/**
 * Unlocks sound on the first tap, pauses it while the page is hidden, and plays the click for buttons
 * inside a `data-ui-click` area (game menus, popups, notebook). A nearer `data-ui-click="off"` opts out.
 * A button that plays its own effect gets no click.
 */
export function installGameAudio(): () => void {
  const onClick = (event: Event) => {
    unlock();
    const button = event.target instanceof Element ? event.target.closest('button, [role="button"]') : null;
    const area = button?.closest('[data-ui-click]');
    if (!area || area.getAttribute('data-ui-click') === 'off') return;
    const before = sfxRequests;
    // Wait for the button's own handler: if it played an effect, stay silent.
    window.setTimeout(() => {
      if (sfxRequests === before) playSfx('click');
    });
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
