import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/**
 * The one toast of the game: a small paper slip with one short line (4 words at most).
 * It sits above the dock and app tab bars, and never takes a touch.
 * `inApp`: rendered inside an app, whose area already ends above the home bar.
 */
export function GameToast({ message, inApp = false }: { message: string | null; inApp?: boolean }) {
  const y = useReducedMotion() ? 0 : 8;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 z-[90] flex select-none justify-center px-6"
      style={{ bottom: inApp ? '120px' : 'calc(var(--phone-system-bottom, 44px) + 120px)' }}
    >
      <AnimatePresence mode="wait">
        {message && (
          <motion.p
            key={message}
            data-game-toast
            initial={{ opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="max-w-full truncate rounded-[4px] bg-game-paper px-4 py-2 font-sans text-ios-footnote font-medium text-game-ink shadow-md"
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
