import { useCallback, useEffect, useRef, useState } from 'react';
import type { SixthSenseState } from '../../shared/contracts/case-schema';
import { CutIn } from '../../shared/ui/CutIn';
import { SixthSenseIcon } from '../../shared/ui/SixthSenseIcon';
import { playSfx } from '../../shared/audio/gameAudio';
import wifeEyes from './assets/l0-wife-eyes-sketch.webp';
import wifeEyesLoop from './assets/l0-wife-eyes-loop.webp';
import wifeEyesStill from './assets/l0-wife-eyes-still.webp';
import { SixthSenseList } from './SixthSenseList';
import {
  COOLDOWN_MS, DONE_LINE, MAX_USES, MISSING_LINE, hintHistory, moreHint, pressSixthSense,
  type Hint, type HintCase, type PinnedTag,
} from './sixthSense';

interface SixthSenseButtonProps {
  caseConfig: HintCase;
  tags: readonly PinnedTag[];
  state: SixthSenseState;
  /** The guided tutorial press costs no use. */
  freePress: boolean;
  onSpend: (nodeId: string, free: boolean) => void;
}

/** Shared by the eye button and by the tag of the open drawer. */
const EYE_CLASS = 'flex flex-col items-center justify-center gap-0.5 rounded-l-[12px] border border-r-0 border-white/15 bg-game-backdrop/95 text-game-amber shadow-[-4px_6px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-95 disabled:text-game-text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-game-amber';

const clock = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':');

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
  const [listOpen, setListOpen] = useState(false);
  const eyeRef = useRef<HTMLButtonElement>(null);
  // The eye keeps the focus while it is hidden under the drawer, so closing returns to it.
  const closeList = useCallback(() => {
    setListOpen(false);
    eyeRef.current?.focus({ preventScroll: true });
  }, []);
  const msLeft = useCooldownLeft(state.cooldownUntil);
  const seconds = Math.ceil(msLeft / 1000);
  const usesLeft = Math.max(0, MAX_USES - state.used);
  /** Share of the eye that is lit, from the bottom up. */
  const filled = usesLeft ? Math.max(0, 1 - msLeft / COOLDOWN_MS) : 0;
  const lift = (1 - filled) * 100;

  useEffect(() => {
    new Image().src = wifeEyes;
    new Image().src = wifeEyesLoop;
    new Image().src = wifeEyesStill;
  }, []);

  const showNew = (hint: Hint, spend: string | undefined, free: boolean) => {
    if (listOpen) closeList();
    setShown({ hint, isNew: Boolean(spend) });
    if (spend) onSpend(spend, free);
  };

  const press = () => {
    const result = pressSixthSense(caseConfig, tags, state, Date.now(), freePress);
    if (result.kind === 'list') setListOpen(true);
    else if (result.kind === 'show') showNew(result.hint, result.spend, freePress);
  };

  const more = moreHint(caseConfig, tags, state, Date.now());
  /** Why there is nothing new to ask for, if so. It is the label of the disabled button. */
  const nothingNew = more.hint.kind === 'done' ? 'Đủ manh mối rồi'
    : more.hint.kind === 'missing' ? 'Chưa có gợi ý'
    : !usesLeft ? 'Hết lượt hỏi'
    : more.hint.kind === 'hinted' ? 'Hết gợi ý mới'
    : undefined;
  const askLabel = nothingNew ?? (seconds ? `Hồi sau ${clock(seconds)}` : 'Hỏi thêm');

  const face = (
    <>
      {/* A dim eye with a lit copy on top. Two opposite slides uncover the copy from the bottom up. */}
      <span aria-hidden="true" data-cooldown-fill={filled.toFixed(2)} className="relative block h-7 w-7">
        <SixthSenseIcon className="absolute inset-0 h-full w-full opacity-30" />
        <span className="absolute inset-0 overflow-hidden motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-linear" style={{ transform: `translateY(${lift}%)` }}>
          <span className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-linear" style={{ transform: `translateY(-${lift}%)` }}>
            <SixthSenseIcon className="h-full w-full" />
          </span>
        </span>
      </span>
      <span aria-hidden="true" className="text-ios-caption-2 font-semibold leading-none tabular-nums text-game-text">
        {usesLeft}/{MAX_USES}
      </span>
    </>
  );

  const hint = shown?.hint;
  const line = !hint ? '' : hint.kind === 'clue' ? hint.line : hint.kind === 'done' ? DONE_LINE : MISSING_LINE;

  return (
    <div className="relative h-full w-full">
      <button
        ref={eyeRef}
        type="button"
        data-sixth-sense
        disabled={state.solved}
        aria-label={`Giác quan thứ 6, còn ${usesLeft} lượt${seconds ? `, chờ ${seconds} giây` : ''}`}
        onClick={press}
        className={`h-full w-full ${EYE_CLASS} ${listOpen ? 'opacity-0' : ''}`}
      >
        {face}
      </button>

      {listOpen && !state.solved && eyeRef.current && (
        <SixthSenseList
          anchor={eyeRef.current.parentElement!}
          tagClassName={EYE_CLASS}
          tag={face}
          hints={hintHistory(caseConfig, tags, state)}
          usesLeft={nothingNew ? undefined : usesLeft}
          askLabel={askLabel}
          canAsk={more.ready && !seconds}
          onAsk={() => { if (more.hint.kind === 'clue') showNew(more.hint, more.hint.nodeId, false); }}
          onReplay={replayed => setShown({ hint: replayed, isNew: false })}
          onClose={closeList}
        />
      )}

      {shown && (
        <CutIn
          name="sixth-sense"
          src={wifeEyes}
          still={wifeEyesStill}
          loop={wifeEyesLoop}
          aspectClass="aspect-[320/103]"
          animate={shown.isNew}
          onShown={() => { if (shown.isNew) playSfx('sense'); }}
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
