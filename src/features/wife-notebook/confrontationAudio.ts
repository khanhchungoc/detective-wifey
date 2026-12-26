import {
  SpeechAudioPlayer,
  type SpeechAudioClipMeta,
  type SpeechAudioDependencies,
} from '../../shared/audio/speechAudioPlayer';

export {
  buildTextProgressTable,
  buildSpeechEnvelopeFromSamples,
  buildEstimatedSpeechEnvelope,
  getSpeechProgressAtTime,
  computeRevealedCharCount,
} from '../../shared/audio/speechAudioPlayer';

export type {
  SpeechEnvelope,
  TextProgressTable,
  ActiveAudioPlayback,
  AudioContextPort,
  HtmlAudioPort,
  SpeechAudioDependencies as ConfrontationAudioDependencies,
} from '../../shared/audio/speechAudioPlayer';

export interface ConfrontationAudioClipMeta extends SpeechAudioClipMeta {
  choiceId: string;
  variant: string;
}

const LEVEL_AUDIO_DIRS: Readonly<Record<string, string>> = {
  case_01: './audio/confrontation/level_01',
  case_02: './audio/confrontation/level_02',
};

export function hasConfrontationAudioManifest(caseId: string): boolean {
  return Boolean(LEVEL_AUDIO_DIRS[caseId]);
}

export function getConfrontationAudioDir(caseId: string): string | null {
  return LEVEL_AUDIO_DIRS[caseId] ?? null;
}

export class ConfrontationAudioPlayer extends SpeechAudioPlayer {
  constructor(deps: SpeechAudioDependencies = {}) {
    super(LEVEL_AUDIO_DIRS, deps);
  }
}

export const confrontationAudioPlayer = new ConfrontationAudioPlayer();
