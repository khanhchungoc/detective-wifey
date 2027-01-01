import { useEffect, useState } from 'react';
import type { SixthSenseState } from '../../shared/contracts/case-schema';
import { CutIn } from '../../shared/ui/CutIn';
import { SixthSenseIcon } from '../../shared/ui/SixthSenseIcon';
import { playSfx, preloadSfx } from '../../shared/audio/gameAudio';
import wifeEyes from './assets/l0-wife-eyes-sketch.webp';
import wifeEyesStill from './assets/l0-wife-eyes-still.webp';
import { COOLDOWN_MS, DONE_LINE, MAX_USES, MISSING_LINE, pressSixthSense, type Hint, type HintCase, type PinnedTag } from './sixthSense';

const RING_LENGTH = 2 * Math.PI * 14;

interface SixthSenseButtonProps {
  caseConfig: HintCase;
  tags: readonly PinnedTag[];
  state: SixthSenseState;
  /** The guided tutorial press costs no use. */
  freePress: boolean;
  onSpend: (nodeId: string, free: boolean) => void;
}

/** Milliseconds left of the cooldown, by the real clock. */
function useCooldownLeft(until: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return undefined;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [until]);
  return Math.max(0, until - now);
}

export function SixthSenseButton({ caseConfig, tags, state, freePress, onSpend }: SixthSenseButtonProps) {
  const [shown, setShown] = useState<{ hint: Hint; isNew: boolean } | null>(null);
  const msLeft = useCooldownLeft(state.cooldownUntil);
  const seconds = Math.ceil(msLeft / 1000);
  const filled = Math.max(0, 1 - msLeft / COOLDOWN_MS);
  const usesLeft = Math.max(0, MAX_USES - state.used);

  const press = () => {
    const result = pressSixthSense(caseConfig, tags, state, Date.now(), freePress);
    if (result.kind === 'none') return;
    setShown({ hint: result.hint, isNew: Boolean(result.spend) });
    if (!result.spend) return;
    onSpend(result.spend, freePress);
    playSfx('sense');
  };

  const hint = shown?.hint;
  const line = !hint ? '' : hint.kind === 'clue' ? hint.line : hint.kind === 'done' ? DONE_LINE : MISSING_LINE;

  return (
    <div className="relative h-full w-full">
      <button
        type="button"
        data-sixth-sense
        disabled={state.solved}
        aria-label={`Giác quan thứ 6, còn ${usesLeft} lượt${seconds ? `, chờ ${seconds} giây` : ''}`}
        onPointerEnter={() => { preloadSfx('sense'); new Image().src = wifeEyes; new Image().src = wifeEyesStill; }}
        onClick={press}
        className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-bl-[12px] border border-r-0 border-t-white/30 border-white/15 bg-game-backdrop/95 text-game-amber shadow-[-4px_6px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-95 disabled:text-game-text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber"
      >
        <span aria-hidden="true" className={`relative flex h-8 w-8 items-center justify-center ${usesLeft ? '' : 'opacity-50'}`}>
          <svg viewBox="0 0 32 32" fill="none" strokeWidth="2.5" className="absolute inset-0 -rotate-90">
            <circle cx="16" cy="16" r="14" stroke="currentColor" className="opacity-25" />
            <circle data-cooldown-ring cx="16" cy="16" r="14" stroke="currentColor" strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - filled)} className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300 motion-safe:ease-linear" />
          </svg>
          <SixthSenseIcon className="h-5 w-5" />
        </span>
        <span aria-hidden="true" className="text-ios-caption-2 font-semibold leading-none tabular-nums text-game-text">
          {usesLeft}/{MAX_USES}
        </span>
      </button>

      {shown && (
        <CutIn
          name="sixth-sense"
          src={wifeEyes}
          still={wifeEyesStill}
          aspectClass="aspect-[320/103]"
          animate={shown.isNew}
          onDone={() => setShown(null)}
          caption={
            <p data-sixth-sense-bubble className="text-ios-title-2 font-bold leading-snug text-game-paper [text-shadow:0_2px_12px_rgba(0,0,0,0.9)]">
              {line}
            </p>
          }
        />
      )}
    </div>
  );
}
