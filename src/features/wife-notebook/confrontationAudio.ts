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

import { confrontationAudioDirs } from '../../shared/audio/voicePacks';

export interface ConfrontationAudioClipMeta extends SpeechAudioClipMeta {
  choiceId: string;
  variant: string;
}

export function hasConfrontationAudioManifest(caseId: string): boolean {
  return Boolean(confrontationAudioDirs[caseId]);
}

export function getConfrontationAudioDir(caseId: string): string | null {
  return confrontationAudioDirs[caseId] ?? null;
}

export class ConfrontationAudioPlayer extends SpeechAudioPlayer {
  constructor(deps: SpeechAudioDependencies = {}) {
    super(confrontationAudioDirs, deps);
  }
}

export const confrontationAudioPlayer = new ConfrontationAudioPlayer();
