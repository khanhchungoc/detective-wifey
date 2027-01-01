import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export const CUT_IN_MS = 2000;

interface CutInProps {
  name: string;
  /** Animated picture, CUT_IN_MS long. */
  src: string;
  /** Shown instead of the animation for reduced motion. */
  still: string;
  /** Width and height of the picture, as a Tailwind aspect class. */
  aspectClass: string;
  /** Called once: after CUT_IN_MS, or when the player taps to skip. */
  onDone: () => void;
}

/** A full-phone picture band between a tap and its result. */
export function CutIn({ name, src, still, aspectClass, onDone }: CutInProps) {
  const done = useRef(onDone);
  done.current = onDone;
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    done.current();
  };

  useEffect(() => {
    finished.current = false;
    const timer = window.setTimeout(finish, CUT_IN_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const shell = typeof document === 'undefined' ? null : document.querySelector('.phone-shell');
  if (!shell) return null;
  return createPortal(
    <button
      type="button"
      data-cut-in={name}
      aria-label="Bỏ qua cắt cảnh"
      // React events bubble out of a portal, so the screen behind must not see these.
      onPointerDown={event => event.stopPropagation()}
      onTouchStart={event => event.stopPropagation()}
      onClick={event => { event.stopPropagation(); finish(); }}
      className="absolute inset-0 z-[90] flex items-center bg-black/60"
    >
      <picture className="w-full">
        <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
        <img src={src} alt="" draggable={false} className={`cut-in-slide w-full border-y-4 border-game-crimson object-cover ${aspectClass}`} />
      </picture>
    </button>,
    shell,
  );
}
