export interface SpeechAudioClipMeta {
  id: string;
  file: string;
  durationSec: number;
  speaker: 'wife' | 'husband';
  choiceId?: string;
  beatId?: string;
  variant?: string;
  sourceText?: string;
  spokenText?: string;
  preSfxUrl?: string;
}

interface RawSpeechAudioManifest {
  items?: SpeechAudioClipMeta[];
}

export interface SpeechEnvelope {
  frameSec: number;
  durationSec: number;
  /** Cumulative voiced speech progress in [0, 1] sampled at each frame boundary. */
  cumProgress: Float32Array;
}

export interface TextProgressTable {
  chars: string[];
  /** Cumulative normalized spoken syllable progress in [0, 1] after each character. */
  cumProgress: number[];
}

export interface ActiveAudioPlayback {
  readonly clipId: string;
  readonly durationSec: number;
  getDurationSec: () => number;
  getElapsedSec: () => number;
  isPlaying: () => boolean;
  getEnvelope: () => SpeechEnvelope | null;
  stop: () => void;
}

interface CachedAudioClip {
  meta: SpeechAudioClipMeta;
  url: string;
  audioBuffer: AudioBuffer | null;
  envelope: SpeechEnvelope;
}

export interface AudioContextPort {
  readonly state: string;
  readonly currentTime: number;
  readonly destination: AudioNode;
  resume: () => Promise<void>;
  decodeAudioData: (audioData: ArrayBuffer) => Promise<AudioBuffer>;
  createGain: () => GainNode;
  createBufferSource: () => AudioBufferSourceNode;
}

export interface HtmlAudioPort {
  src: string;
  muted: boolean;
  currentTime: number;
  duration: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play: () => Promise<void> | void;
  pause: () => void;
}

export interface SpeechAudioDependencies {
  fetchFn?: typeof fetch;
  createAudioContext?: () => AudioContextPort | null;
  createHtmlAudio?: (url: string) => HtmlAudioPort | null;
  now?: () => number;
}

const DEFAULT_FRAME_SEC = 0.025;
const VIETNAMESE_CHAR_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const LETTER_OR_DIGIT_REGEX = /[\p{L}\p{N}]/u;
const TRIM_PUNCT_REGEX = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const VOWEL_CLUSTER_REGEX = /[aeiouyàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹ]+/gi;

const SPECIAL_ABBREVIATION_SYLLABLES: Readonly<Record<string, number>> = {
  ot: 2,
  vip: 1,
  pos: 1,
  hr: 2,
  be: 2,
  pt: 2,
};

function estimateTokenSyllables(token: string): number {
  const clean = token.replace(TRIM_PUNCT_REGEX, '');
  if (!clean) return 0;

  if (/^\d{1,2}:\d{2}$/.test(clean)) return 4.5;
  if (/^\d{1,2}\/\d{1,2}(?:\/\d{2,4})?$/.test(clean)) return 4;

  if (/\d/.test(clean)) {
    const lower = clean.toLowerCase();
    if (/^\d+k$/.test(lower)) return 3;
    if (/^\d{1,3}(?:\.\d{3})+đ?$/.test(lower)) return 3;
    const digits = clean.replace(/\D/g, '');
    if (digits.length >= 3) return digits.length;
    if (digits.length === 2) return 2;
    return 1;
  }

  const lower = clean.toLowerCase();
  if (SPECIAL_ABBREVIATION_SYLLABLES[lower] !== undefined) {
    return SPECIAL_ABBREVIATION_SYLLABLES[lower];
  }

  if (VIETNAMESE_CHAR_REGEX.test(clean)) {
    return 1;
  }

  const clusters = clean.match(VOWEL_CLUSTER_REGEX);
  return Math.max(1, clusters ? clusters.length : 1);
}

/**
 * Builds a cumulative spoken-syllable lookup table over Unicode characters of `text`,
 * handling Vietnamese words, times (21:25), phone digits, currency, and multi-syllable loanwords.
 */
export function buildTextProgressTable(text: string): TextProgressTable {
  const chars = Array.from(text);
  const weights = new Array<number>(chars.length).fill(0);

  let i = 0;
  while (i < chars.length) {
    if (/\s/.test(chars[i])) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < chars.length && !/\s/.test(chars[j])) {
      j += 1;
    }
    const token = chars.slice(i, j).join('');
    const syllables = estimateTokenSyllables(token);
    const letterIndices: number[] = [];
    for (let k = i; k < j; k += 1) {
      if (LETTER_OR_DIGIT_REGEX.test(chars[k])) {
        letterIndices.push(k);
      }
    }
    if (letterIndices.length > 0 && syllables > 0) {
      const perCharWeight = syllables / letterIndices.length;
      for (const idx of letterIndices) {
        weights[idx] = perCharWeight;
      }
    }
    i = j;
  }

  const cumProgress = new Array<number>(chars.length + 1).fill(0);
  let total = 0;
  for (let idx = 0; idx < weights.length; idx += 1) {
    total += weights[idx];
    cumProgress[idx + 1] = total;
  }

  if (total > 0) {
    for (let idx = 0; idx < cumProgress.length; idx += 1) {
      cumProgress[idx] = cumProgress[idx] / total;
    }
  } else {
    const denom = Math.max(1, chars.length);
    for (let idx = 0; idx <= chars.length; idx += 1) {
      cumProgress[idx] = idx / denom;
    }
  }

  return { chars, cumProgress };
}

function buildLinearEnvelope(durationSec: number, frameSec = DEFAULT_FRAME_SEC): SpeechEnvelope {
  const safeDuration = Math.max(0.05, durationSec);
  const steps = Math.max(2, Math.ceil(safeDuration / frameSec));
  const cumProgress = new Float32Array(steps + 1);
  for (let i = 0; i <= steps; i += 1) {
    cumProgress[i] = i / steps;
  }
  return { frameSec, durationSec: safeDuration, cumProgress };
}

/**
 * Extracts a cumulative voiced-speech activity curve from PCM samples so character reveal
 * pauses during breaths, sighs, and sentence gaps while advancing smoothly during active speech.
 */
export function buildSpeechEnvelopeFromSamples(
  samples: Float32Array,
  sampleRate: number,
  frameSec = DEFAULT_FRAME_SEC,
): SpeechEnvelope {
  const safeRate = Math.max(1, sampleRate);
  const durationSec = samples.length / safeRate;
  const win = Math.max(1, Math.round(safeRate * frameSec));
  const frameCount = Math.floor(samples.length / win);

  if (frameCount < 2) {
    return buildLinearEnvelope(durationSec, frameSec);
  }

  const rms = new Float32Array(frameCount);
  for (let f = 0; f < frameCount; f += 1) {
    const start = f * win;
    let sumSq = 0;
    for (let j = 0; j < win; j += 1) {
      const sample = samples[start + j];
      sumSq += sample * sample;
    }
    rms[f] = Math.sqrt(sumSq / win);
  }

  const sorted = Float32Array.from(rms).sort();
  const p90 = sorted[Math.floor(sorted.length * 0.9)] ?? 0;
  if (p90 <= 1e-5) {
    return buildLinearEnvelope(durationSec, frameSec);
  }

  const floor = p90 * 0.14;
  const active = new Uint8Array(frameCount);
  for (let f = 0; f < frameCount; f += 1) {
    active[f] = rms[f] > floor ? 1 : 0;
  }

  // Suppress isolated <= 100ms breath or click bursts surrounded by silence.
  for (let f = 0; f < frameCount; f += 1) {
    if (!active[f]) continue;
    let end = f;
    while (end < frameCount && active[end]) end += 1;
    const burstLen = end - f;
    if (burstLen <= 4) {
      let hasNearbyBefore = false;
      for (let b = Math.max(0, f - 4); b < f; b += 1) {
        if (active[b]) {
          hasNearbyBefore = true;
          break;
        }
      }
      let hasNearbyAfter = false;
      for (let a = end; a < Math.min(frameCount, end + 4); a += 1) {
        if (active[a]) {
          hasNearbyAfter = true;
          break;
        }
      }
      if (!hasNearbyBefore && !hasNearbyAfter) {
        for (let k = f; k < end; k += 1) {
          active[k] = 0;
        }
      }
    }
    f = end;
  }

  const cumProgress = new Float32Array(frameCount + 1);
  let totalActive = 0;
  for (let f = 0; f < frameCount; f += 1) {
    totalActive += active[f];
    cumProgress[f + 1] = totalActive;
  }

  if (totalActive <= 0) {
    return buildLinearEnvelope(durationSec, frameSec);
  }

  for (let f = 0; f <= frameCount; f += 1) {
    cumProgress[f] = cumProgress[f] / totalActive;
  }

  return {
    frameSec,
    durationSec,
    cumProgress,
  };
}

/**
 * Fallback envelope when decoded PCM is unavailable: allocates pause time at punctuation
 * boundaries over `durationSec` so fallback reveal pacing remains natural.
 */
export function buildEstimatedSpeechEnvelope(
  text: string,
  durationSec: number,
  frameSec = DEFAULT_FRAME_SEC,
): SpeechEnvelope {
  const safeDuration = Math.max(0.1, durationSec);
  const chars = Array.from(text);
  if (chars.length === 0) {
    return buildLinearEnvelope(safeDuration, frameSec);
  }

  const weights: number[] = chars.map((ch, idx) => {
    if (ch === '.' && chars[idx + 1] === '.' && chars[idx + 2] === '.') return 0;
    if (ch === '.' || ch === '!' || ch === '?') return 5;
    if (ch === ',') return 3;
    if (LETTER_OR_DIGIT_REGEX.test(ch)) return 1;
    return 0.2;
  });
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  if (totalWeight <= 0) {
    return buildLinearEnvelope(safeDuration, frameSec);
  }

  const frameCount = Math.max(4, Math.ceil(safeDuration / frameSec));
  const cumProgress = new Float32Array(frameCount + 1);

  const charCum: number[] = [0];
  let acc = 0;
  let speechAcc = 0;
  const speechCum: number[] = [0];
  for (let i = 0; i < chars.length; i += 1) {
    acc += weights[i];
    charCum.push(acc / totalWeight);
    const isSpeech = LETTER_OR_DIGIT_REGEX.test(chars[i]) ? 1 : 0;
    speechAcc += isSpeech;
    speechCum.push(speechAcc);
  }
  const totalSpeech = Math.max(1, speechAcc);

  let ptr = 0;
  for (let f = 1; f <= frameCount; f += 1) {
    const tFrac = f / frameCount;
    while (ptr < chars.length && charCum[ptr + 1] < tFrac) {
      ptr += 1;
    }
    cumProgress[f] = speechCum[ptr] / totalSpeech;
  }
  cumProgress[frameCount] = 1;

  return { frameSec, durationSec: safeDuration, cumProgress };
}

export function getSpeechProgressAtTime(envelope: SpeechEnvelope, elapsedSec: number): number {
  const { cumProgress, frameSec, durationSec } = envelope;
  if (cumProgress.length < 2 || durationSec <= 0) return 1;
  const clamped = Math.max(0, Math.min(durationSec, elapsedSec));
  const exactIndex = clamped / frameSec;
  const lowIndex = Math.min(cumProgress.length - 1, Math.floor(exactIndex));
  const highIndex = Math.min(cumProgress.length - 1, lowIndex + 1);
  const frac = Math.max(0, Math.min(1, exactIndex - lowIndex));
  return cumProgress[lowIndex] + (cumProgress[highIndex] - cumProgress[lowIndex]) * frac;
}

export function computeRevealedCharCount(
  textTable: TextProgressTable,
  envelope: SpeechEnvelope,
  elapsedSec: number,
  durationSec: number,
): number {
  const totalChars = textTable.chars.length;
  if (totalChars === 0) return 0;
  if (elapsedSec >= durationSec - 0.015) return totalChars;
  if (elapsedSec <= 0) return 0;

  const speechProgress = getSpeechProgressAtTime(envelope, elapsedSec);
  if (speechProgress <= 0) return 0;
  if (speechProgress >= 0.999) return totalChars;

  let count = 0;
  while (count < totalChars && textTable.cumProgress[count + 1] <= speechProgress + 1e-6) {
    count += 1;
  }
  return count;
}

function defaultCreateAudioContext(): AudioContextPort | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: new () => AudioContextPort;
    webkitAudioContext?: new () => AudioContextPort;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function defaultCreateHtmlAudio(url: string): HtmlAudioPort | null {
  if (typeof Audio === 'undefined') return null;
  try {
    return new Audio(url) as unknown as HtmlAudioPort;
  } catch {
    return null;
  }
}

const speakingPlayers = new Set<object>();
const speechListeners = new Set<(active: boolean) => void>();

/** Tells background music when any voice player is busy, so it can duck. */
export function subscribeSpeechActivity(listener: (active: boolean) => void): () => void {
  speechListeners.add(listener);
  return () => { speechListeners.delete(listener); };
}

/**
 * Manages level audio manifest loading, Web Audio decoding, speech-envelope caching,
 * iOS Safari gesture-unlocked playback, mute gain control, and deterministic fallback timers.
 */
export class SpeechAudioPlayer {
  private manifests = new Map<string, ReadonlyMap<string, SpeechAudioClipMeta>>();
  private manifestRequests = new Map<string, Promise<ReadonlyMap<string, SpeechAudioClipMeta>>>();
  private clipCache = new Map<string, CachedAudioClip>();
  private clipRequests = new Map<string, Promise<CachedAudioClip | null>>();
  private sfxCache = new Map<string, AudioBuffer | null>();
  private audioCtx: AudioContextPort | null = null;
  private gainNode: GainNode | null = null;
  private muted = false;
  private stopper: (() => void) | null = null;
  private activeHtmlAudio: HtmlAudioPort | null = null;

  private readonly levelAudioDirs: Readonly<Record<string, string>>;
  private readonly fetchFn: typeof fetch | null;
  private readonly createAudioContext: () => AudioContextPort | null;
  private readonly createHtmlAudio: (url: string) => HtmlAudioPort | null;
  private readonly now: () => number;

  constructor(
    levelAudioDirs: Readonly<Record<string, string>>,
    deps: SpeechAudioDependencies = {},
  ) {
    this.levelAudioDirs = levelAudioDirs;
    this.fetchFn = deps.fetchFn ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.createAudioContext = deps.createAudioContext ?? defaultCreateAudioContext;
    this.createHtmlAudio = deps.createHtmlAudio ?? defaultCreateHtmlAudio;
    this.now = deps.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  }

  hasManifest(caseId: string): boolean {
    return Boolean(this.levelAudioDirs[caseId]);
  }

  getAudioDir(caseId: string): string | null {
    return this.levelAudioDirs[caseId] ?? null;
  }

  private get activeStopper(): (() => void) | null {
    return this.stopper;
  }

  private set activeStopper(next: (() => void) | null) {
    this.stopper = next;
    if (next) speakingPlayers.add(this);
    else speakingPlayers.delete(this);
    speechListeners.forEach(listener => listener(speakingPlayers.size > 0));
  }

  private ensureAudioContext(): AudioContextPort | null {
    if (this.audioCtx) return this.audioCtx;
    const ctx = this.createAudioContext();
    if (!ctx) return null;
    this.audioCtx = ctx;
    try {
      const gain = ctx.createGain();
      gain.gain.value = this.muted ? 0 : 1;
      gain.connect(ctx.destination);
      this.gainNode = gain;
    } catch {
      this.gainNode = null;
    }
    return ctx;
  }

  unlock(): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void Promise.resolve(ctx.resume()).catch(() => {});
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : 1;
    }
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.muted = muted;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  getCachedManifest(caseId: string): ReadonlyMap<string, SpeechAudioClipMeta> | null {
    return this.manifests.get(caseId) ?? null;
  }

  async loadManifest(caseId: string): Promise<ReadonlyMap<string, SpeechAudioClipMeta>> {
    const cached = this.manifests.get(caseId);
    if (cached) return cached;

    const existing = this.manifestRequests.get(caseId);
    if (existing) return existing;

    const dir = this.getAudioDir(caseId);
    if (!dir || !this.fetchFn) {
      const empty = new Map<string, SpeechAudioClipMeta>();
      this.manifests.set(caseId, empty);
      return empty;
    }

    const req = (async () => {
      try {
        const res = await this.fetchFn!(`${dir}/manifest.json`);
        if (!res.ok) {
          const empty = new Map<string, SpeechAudioClipMeta>();
          this.manifests.set(caseId, empty);
          return empty;
        }
        const json = (await res.json()) as RawSpeechAudioManifest;
        const map = new Map<string, SpeechAudioClipMeta>();
        for (const item of json.items ?? []) {
          if (item?.id && item?.file) {
            map.set(item.id, item);
          }
        }
        this.manifests.set(caseId, map);
        return map;
      } catch {
        const empty = new Map<string, SpeechAudioClipMeta>();
        this.manifests.set(caseId, empty);
        return empty;
      } finally {
        this.manifestRequests.delete(caseId);
      }
    })();

    this.manifestRequests.set(caseId, req);
    return req;
  }

  private async loadAndDecodeClip(
    caseId: string,
    meta: SpeechAudioClipMeta,
  ): Promise<CachedAudioClip | null> {
    const cacheKey = `${caseId}:${meta.id}`;
    const cached = this.clipCache.get(cacheKey);
    if (cached) return cached;

    const inflight = this.clipRequests.get(cacheKey);
    if (inflight) return inflight;

    const dir = this.getAudioDir(caseId);
    if (!dir) return null;
    const url = `${dir}/${meta.file}`;

    const req = (async (): Promise<CachedAudioClip | null> => {
      const fallbackEnvelope = buildEstimatedSpeechEnvelope(
        meta.sourceText ?? '',
        meta.durationSec || 2,
      );
      if (!this.fetchFn) {
        const entry: CachedAudioClip = { meta, url, audioBuffer: null, envelope: fallbackEnvelope };
        this.clipCache.set(cacheKey, entry);
        return entry;
      }

      try {
        const ctx = this.ensureAudioContext();
        if (!ctx) {
          const entry: CachedAudioClip = { meta, url, audioBuffer: null, envelope: fallbackEnvelope };
          this.clipCache.set(cacheKey, entry);
          return entry;
        }

        const res = await this.fetchFn(url);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuf);
        const channel = audioBuffer.getChannelData(0);
        const envelope = buildSpeechEnvelopeFromSamples(channel, audioBuffer.sampleRate);
        const entry: CachedAudioClip = { meta, url, audioBuffer, envelope };
        this.clipCache.set(cacheKey, entry);
        return entry;
      } catch {
        const entry: CachedAudioClip = { meta, url, audioBuffer: null, envelope: fallbackEnvelope };
        this.clipCache.set(cacheKey, entry);
        return entry;
      } finally {
        this.clipRequests.delete(cacheKey);
      }
    })();

    this.clipRequests.set(cacheKey, req);
    return req;
  }

  async prefetchClips(caseId: string, clipIds: readonly (string | undefined)[]): Promise<void> {
    if (!this.hasManifest(caseId)) return;
    const manifest = await this.loadManifest(caseId);
    const uniqueIds = new Set(clipIds.filter((id): id is string => Boolean(id)));
    await Promise.all(
      Array.from(uniqueIds).map(id => {
        const meta = manifest.get(id);
        if (!meta) return Promise.resolve(null);
        if (meta.preSfxUrl) {
          void this.loadSfxBuffer(meta.preSfxUrl);
        }
        return this.loadAndDecodeClip(caseId, meta);
      }),
    );
  }

  private async loadSfxBuffer(url: string): Promise<AudioBuffer | null> {
    if (this.sfxCache.has(url)) return this.sfxCache.get(url) ?? null;
    if (!this.fetchFn) return null;
    const ctx = this.ensureAudioContext();
    if (!ctx) return null;
    try {
      const res = await this.fetchFn(url);
      if (!res.ok) {
        this.sfxCache.set(url, null);
        return null;
      }
      const buf = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf);
      this.sfxCache.set(url, decoded);
      return decoded;
    } catch {
      this.sfxCache.set(url, null);
      return null;
    }
  }

  /**
   * Plays a short one-shot pre-roll SFX (e.g. door lock click) before a dialogue clip.
   * Gracefully calls `onEnded` immediately if decoding/playback fails so speech never stalls.
   */
  playSfxUrl(url: string, onEnded: () => void): () => void {
    this.stop();
    let stopped = false;
    let ended = false;
    let sourceNode: AudioBufferSourceNode | null = null;
    let watchdogTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanupTimer = () => {
      if (watchdogTimer !== null) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    };

    const finish = () => {
      if (stopped || ended) return;
      ended = true;
      cleanupTimer();
      if (this.activeStopper === stop) {
        this.activeStopper = null;
      }
      onEnded();
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      cleanupTimer();
      if (sourceNode) {
        try {
          sourceNode.onended = null;
          sourceNode.stop();
          sourceNode.disconnect();
        } catch {
          // Ignore already-stopped nodes.
        }
        sourceNode = null;
      }
      if (this.activeStopper === stop) {
        this.activeStopper = null;
      }
    };

    this.activeStopper = stop;

    const startBuffer = (buffer: AudioBuffer | null) => {
      if (stopped || ended) return;
      const ctx = this.ensureAudioContext();
      if (!buffer || !ctx || !this.gainNode) {
        finish();
        return;
      }
      try {
        if (ctx.state === 'suspended') {
          void Promise.resolve(ctx.resume()).catch(() => {});
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.gainNode);
        src.onended = finish;
        sourceNode = src;
        src.start(0);
        watchdogTimer = setTimeout(finish, Math.ceil(buffer.duration * 1000) + 250);
      } catch {
        finish();
      }
    };

    if (this.sfxCache.has(url)) {
      startBuffer(this.sfxCache.get(url) ?? null);
    } else {
      watchdogTimer = setTimeout(finish, 2500);
      void this.loadSfxBuffer(url).then((buf) => {
        cleanupTimer();
        startBuffer(buf);
      });
    }

    return stop;
  }

  stop(): void {
    this.activeStopper?.();
    this.activeStopper = null;
  }

  playClip(
    caseId: string,
    clipId: string,
    fallbackText: string,
    callbacks: {
      onReady?: (durationSec: number) => void;
      onEnded: () => void;
    },
  ): ActiveAudioPlayback | null {
    this.stop();

    const manifest = this.manifests.get(caseId);
    const meta = manifest?.get(clipId);
    if (!meta) {
      return null;
    }

    const cacheKey = `${caseId}:${clipId}`;
    const cached = this.clipCache.get(cacheKey);
    const durationSec = Math.max(0.1, cached?.audioBuffer?.duration ?? meta.durationSec);

    let activeDurationSec = durationSec;
    let stopped = false;
    let ended = false;
    let started = false;
    let activeEnvelope: SpeechEnvelope | null =
      cached?.envelope ?? buildEstimatedSpeechEnvelope(fallbackText || meta.sourceText || '', durationSec);
    let sourceNode: AudioBufferSourceNode | null = null;
    let htmlAudio: HtmlAudioPort | null = null;
    let ctxStartTime: number | null = null;
    let wallStartMs: number | null = null;
    let useWallClock = false;
    let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
    let suspendCheckTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanupTimers = () => {
      if (watchdogTimer !== null) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (suspendCheckTimer !== null) {
        clearTimeout(suspendCheckTimer);
        suspendCheckTimer = null;
      }
    };

    const finish = () => {
      if (stopped || ended) return;
      ended = true;
      cleanupTimers();
      if (htmlAudio && this.activeHtmlAudio === htmlAudio) {
        this.activeHtmlAudio = null;
      }
      if (this.activeStopper === stop) {
        this.activeStopper = null;
      }
      callbacks.onEnded();
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      cleanupTimers();
      if (sourceNode) {
        try {
          sourceNode.onended = null;
          sourceNode.stop();
          sourceNode.disconnect();
        } catch {
          // Ignore already-stopped nodes.
        }
        sourceNode = null;
      }
      if (htmlAudio) {
        try {
          htmlAudio.onended = null;
          htmlAudio.onerror = null;
          htmlAudio.pause();
        } catch {
          // Ignore pause errors.
        }
        if (this.activeHtmlAudio === htmlAudio) {
          this.activeHtmlAudio = null;
        }
        htmlAudio = null;
      }
      if (this.activeStopper === stop) {
        this.activeStopper = null;
      }
    };

    this.activeStopper = stop;

    const startWallFallback = (durSec: number) => {
      if (stopped || ended) return;
      activeDurationSec = durSec;
      useWallClock = true;
      wallStartMs = this.now();
      started = true;
      cleanupTimers();
      watchdogTimer = setTimeout(finish, Math.ceil(durSec * 1000) + 40);
      callbacks.onReady?.(durSec);
    };

    const startDecodedClip = (clip: CachedAudioClip) => {
      if (stopped || ended) return;
      activeEnvelope = clip.envelope;
      const clipDuration = Math.max(0.1, clip.audioBuffer?.duration ?? clip.meta.durationSec);
      activeDurationSec = clipDuration;
      const ctx = this.ensureAudioContext();

      if (clip.audioBuffer && ctx && this.gainNode) {
        try {
          if (ctx.state === 'suspended') {
            void Promise.resolve(ctx.resume()).catch(() => {});
          }
          const src = ctx.createBufferSource();
          src.buffer = clip.audioBuffer;
          src.connect(this.gainNode);
          src.onended = () => {
            if (!useWallClock) finish();
          };
          sourceNode = src;
          ctxStartTime = ctx.currentTime;
          wallStartMs = this.now();
          src.start(0);
          started = true;

          // If the browser blocks or suspends Web Audio, promote wall-clock playback so progression never stalls.
          suspendCheckTimer = setTimeout(() => {
            if (stopped || ended) return;
            if (ctx.state !== 'running' && ctxStartTime !== null && ctx.currentTime <= ctxStartTime + 0.01) {
              try {
                src.onended = null;
                src.stop();
                src.disconnect();
              } catch {
                // Ignore stop errors.
              }
              sourceNode = null;
              startWallFallback(clipDuration);
            }
          }, 140);

          watchdogTimer = setTimeout(finish, Math.ceil(clipDuration * 1000) + 350);
          callbacks.onReady?.(clipDuration);
          return;
        } catch {
          // Fall through to HTMLAudio or wall-clock fallback.
        }
      }

      const audio = this.createHtmlAudio(clip.url);
      if (audio) {
        htmlAudio = audio;
        this.activeHtmlAudio = audio;
        audio.muted = this.muted;
        audio.onended = finish;
        audio.onerror = () => startWallFallback(clipDuration);
        try {
          const playRes = audio.play();
          wallStartMs = this.now();
          started = true;
          watchdogTimer = setTimeout(finish, Math.ceil(clipDuration * 1000) + 450);
          if (playRes && typeof (playRes as Promise<void>).catch === 'function') {
            void (playRes as Promise<void>).catch(() => {
              if (this.activeHtmlAudio === htmlAudio) {
                this.activeHtmlAudio = null;
              }
              htmlAudio = null;
              startWallFallback(clipDuration);
            });
          }
          callbacks.onReady?.(clipDuration);
          return;
        } catch {
          if (this.activeHtmlAudio === htmlAudio) {
            this.activeHtmlAudio = null;
          }
          htmlAudio = null;
        }
      }

      startWallFallback(clipDuration);
    };

    if (cached) {
      startDecodedClip(cached);
    } else {
      void this.loadAndDecodeClip(caseId, meta).then(clip => {
        if (stopped || ended) return;
        if (clip) {
          startDecodedClip(clip);
        } else {
          startWallFallback(durationSec);
        }
      });
    }

    return {
      clipId,
      durationSec,
      getDurationSec: () => activeDurationSec,
      getElapsedSec: () => {
        if (ended) return activeDurationSec;
        if (!started) return 0;
        if (useWallClock || !sourceNode || !this.audioCtx || ctxStartTime === null) {
          return wallStartMs !== null ? Math.max(0, (this.now() - wallStartMs) / 1000) : 0;
        }
        return Math.max(0, this.audioCtx.currentTime - ctxStartTime);
      },
      isPlaying: () => !stopped && !ended,
      getEnvelope: () => activeEnvelope,
      stop,
    };
  }
}
