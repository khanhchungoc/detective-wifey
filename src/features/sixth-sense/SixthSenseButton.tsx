import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IoHomeOutline, IoSparklesOutline } from 'react-icons/io5';
import type { SixthSenseState } from '../../shared/contracts/case-schema';
import { playSfx, preloadSfx } from '../../shared/audio/gameAudio';
import wifeEyes from './assets/l0-wife-eyes-sketch.webp';
import { DONE_LINE, MAX_USES, MISSING_LINE, pressSixthSense, type Hint, type HintCase, type PinnedTag } from './sixthSense';

const CUT_IN_MS = 1000;
const BUBBLE_MS = 7000;

interface SixthSenseButtonProps {
  caseConfig: HintCase;
  tags: readonly PinnedTag[];
  state: SixthSenseState;
  inApp: boolean;
  /** The guided tutorial press costs no use. */
  freePress: boolean;
  getAppName: (appId: string) => string | undefined;
  onSpend: (nodeId: string, free: boolean) => void;
  onReturnHome: () => void;
}

/** Seconds left of the cooldown, by the real clock. */
function useSecondsLeft(until: number): number {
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
  return Math.max(0, Math.ceil((until - now) / 1000));
}

export function SixthSenseButton({ caseConfig, tags, state, inApp, freePress, getAppName, onSpend, onReturnHome }: SixthSenseButtonProps) {
  const [bubble, setBubble] = useState<Hint | null>(null);
  const [cutIn, setCutIn] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const seconds = useSecondsLeft(state.cooldownUntil);
  const usesLeft = Math.max(0, MAX_USES - state.used);

  useEffect(() => {
    if (!cutIn) return undefined;
    const timer = window.setTimeout(() => setCutIn(false), CUT_IN_MS);
    return () => window.clearTimeout(timer);
  }, [cutIn]);

  // The bubble closes by itself or on the first touch outside it. The time counts from when it is visible.
  useEffect(() => {
    if (!bubble || cutIn) return undefined;
    const close = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setBubble(null);
    };
    const timer = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    document.addEventListener('pointerdown', close, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', close, true);
    };
  }, [bubble, cutIn]);

  const press = () => {
    const result = pressSixthSense(caseConfig, tags, state, Date.now(), freePress);
    if (result.kind === 'none') return;
    setBubble(result.hint);
    if (!result.spend) return;
    onSpend(result.spend, freePress);
    playSfx('sense');
    setCutIn(true);
  };

  const shell = typeof document === 'undefined' ? null : document.querySelector('.phone-shell');
  const appName = bubble?.kind === 'clue' ? getAppName(bubble.appId) : undefined;
  const line = !bubble ? '' : bubble.kind === 'clue' ? bubble.line : bubble.kind === 'done' ? DONE_LINE : MISSING_LINE;

  return (
    <div ref={rootRef} className="relative h-full w-full">
      <button
        type="button"
        data-sixth-sense
        disabled={state.solved}
        aria-label={`Giác quan thứ 6, còn ${usesLeft} lượt${seconds ? `, chờ ${seconds} giây` : ''}`}
        onPointerEnter={() => preloadSfx('sense')}
        onClick={press}
        className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-bl-[12px] border border-r-0 border-t-white/30 border-white/15 bg-game-backdrop/95 text-game-amber shadow-[-4px_6px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-95 disabled:text-game-text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber"
      >
        <IoSparklesOutline aria-hidden="true" className={`h-[20px] w-[20px] ${seconds || !usesLeft ? 'opacity-50' : ''}`} />
        <span aria-hidden="true" className="text-ios-caption-2 font-semibold leading-none tabular-nums text-game-text">
          {seconds ? `${seconds}s` : `${usesLeft}/${MAX_USES}`}
        </span>
      </button>

      {bubble && !cutIn && (
        <div
          data-sixth-sense-bubble
          role="status"
          className="absolute right-full top-0 mr-2 w-60 cursor-default rounded-2xl rounded-tr-[4px] bg-game-paper px-3.5 py-3 text-left text-game-ink shadow-2xl"
          onPointerDown={event => event.stopPropagation()}
        >
          <p className="text-ios-subheadline">{line}</p>
          {appName && <p className="mt-1 text-ios-caption-1 font-semibold">Mở {appName}</p>}
          {appName && inApp && (
            <button
              type="button"
              onClick={() => { setBubble(null); onReturnHome(); }}
              className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-game-crimson px-3 text-ios-footnote font-semibold text-white active:opacity-85"
            >
              <IoHomeOutline aria-hidden="true" className="h-4 w-4" />
              Về màn hình chính
            </button>
          )}
        </div>
      )}

      {cutIn && shell && createPortal(
        <button
          type="button"
          data-sixth-sense-cut-in
          aria-label="Bỏ qua cắt cảnh"
          onPointerDown={event => event.stopPropagation()}
          onClick={event => { event.stopPropagation(); setCutIn(false); }}
          className="absolute inset-0 z-[90] flex items-center bg-black/60"
        >
          <img src={wifeEyes} alt="" draggable={false} className="sixth-sense-cut aspect-[21/9] w-full border-y-4 border-game-crimson object-cover" />
        </button>,
        shell,
      )}
    </div>
  );
}
