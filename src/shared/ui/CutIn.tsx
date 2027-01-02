import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export const CUT_IN_MS = 2000;

interface CutInProps {
  name: string;
  /** Animated picture, CUT_IN_MS long. */
  src: string;
  /**
   * Shown instead of any animation for reduced motion.
   * Leave it out to play the animation for every player.
   */
  still?: string;
  /** Animated picture that keeps running once the animation ends under a caption. */
  loop?: string;
  /** Width and height of the picture, as a Tailwind aspect class. */
  aspectClass: string;
  /**
   * Text under the picture. With it, the screen behind is blurred and the cut-in stays until the
   * player closes it: a tap or CUT_IN_MS shows the text over the `loop` picture, the next tap closes.
   */
  caption?: ReactNode;
  /** False shows the `loop` picture and the caption at once. */
  animate?: boolean;
  /** Called once, when the picture is on screen (or has failed to load). */
  onShown?: () => void;
  /** Called once: at the end without a caption, or when the player closes a captioned cut-in. */
  onDone: () => void;
}

/** A full-phone picture band between a tap and its result. */
export function CutIn({ name, src, still, loop, aspectClass, caption, animate = true, onShown, onDone }: CutInProps) {
  const captioned = caption !== undefined;
  const [playing, setPlaying] = useState(animate);
  const done = useRef(onDone);
  done.current = onDone;
  const closed = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pictureShown = useRef(false);
  const showPicture = () => {
    if (pictureShown.current) return;
    pictureShown.current = true;
    onShown?.();
  };
  const close = () => {
    if (closed.current) return;
    closed.current = true;
    done.current();
  };
  const advance = () => (captioned && playing ? setPlaying(false) : close());

  useEffect(() => {
    closed.current = false;
    if (!playing) return undefined;
    const timer = window.setTimeout(() => (captioned ? setPlaying(false) : close()), CUT_IN_MS);
    return () => window.clearTimeout(timer);
  }, [playing, captioned]);

  // A captioned cut-in waits for the player, so the keyboard must reach it and leave it.
  useEffect(() => {
    if (!captioned) return undefined;
    const opener = document.activeElement as HTMLElement | null;
    buttonRef.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, [captioned]);

  const shell = typeof document === 'undefined' ? null : document.querySelector('.phone-shell');
  if (!shell) return null;
  return createPortal(
    <div
      data-cut-in={name}
      className={`absolute inset-0 z-[90] ${captioned ? 'motion-safe:animate-fadeIn' : ''}`}
      // React events bubble out of a portal, so the screen behind must not see these.
      onPointerDown={event => event.stopPropagation()}
      onTouchStart={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
      onKeyDown={event => {
        if (!captioned || event.key !== 'Escape') return;
        event.stopPropagation();
        close();
      }}
    >
      {/* The blur never animates: only the opacity of the whole layer fades in. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={captioned && !playing ? 'Đóng gợi ý' : 'Bỏ qua cắt cảnh'}
        onClick={advance}
        className={`absolute inset-0 h-full w-full ${captioned ? 'glass-scrim' : 'bg-black/60'}`}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center">
        <div className="relative w-full">
          <picture className="block w-full">
            {still && <source media="(prefers-reduced-motion: reduce)" srcSet={still} />}
            <img src={playing ? src : loop ?? src} alt="" draggable={false} onLoad={showPicture} onError={showPicture} className={`cut-in-slide w-full border-y-4 border-game-crimson object-cover ${aspectClass}`} />
          </picture>
          {captioned && (
            <div role="status" className="absolute inset-x-0 top-full px-6 pt-6 text-center">
              {!playing && caption}
            </div>
          )}
        </div>
      </div>
    </div>,
    shell,
  );
}
