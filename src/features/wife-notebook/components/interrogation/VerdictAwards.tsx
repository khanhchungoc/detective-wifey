import React from 'react';
import { motion } from 'motion/react';
import { IoSearch } from 'react-icons/io5';
import { POP, REDUCED_FADE } from '../../confrontationMotion';

/** Five point star in a 48x48 box: outer tips and inner corners, clockwise from the top. */
const POINTS = [
  [24, 3], [29.6, 16.3], [44, 17.5], [33, 26.9], [36.3, 41],
  [24, 33.5], [11.7, 41], [15, 26.9], [4, 17.5], [18.4, 16.3],
];
const OUTLINE = `M${POINTS.join('L')}Z`;
const CENTER = '24,24';
const STAR_DELAY_S = 0.3;
const STAR_STEP_S = 0.22;

const StarShape: React.FC<{ earned: boolean }> = ({ earned }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="h-full w-full overflow-visible drop-shadow-md">
    <path d={OUTLINE} strokeWidth="6" strokeLinejoin="round" className={earned ? 'fill-game-gold-edge stroke-game-gold-edge' : 'fill-game-ink-secondary stroke-game-ink-secondary'} />
    {/* Facets alternate light and shade around the centre, which reads as a raised bevel. */}
    {POINTS.map((point, i) => (
      <polygon
        key={i}
        points={`${CENTER} ${point} ${POINTS[(i + 1) % POINTS.length]}`}
        className={earned ? (i % 2 ? 'fill-game-amber' : 'fill-game-gold-light') : i % 2 ? 'fill-game-paper-border' : 'fill-game-paper-slip'}
      />
    ))}
    {earned && <circle cx="19" cy="17" r="2.5" className="fill-game-film-frame" />}
  </svg>
);

export const StarRating: React.FC<{ stars: number; prefersReducedMotion: boolean }> = ({ stars, prefersReducedMotion }) => (
  <div className="mt-3 flex items-end justify-center gap-2" role="img" aria-label={`${stars} trên 3 sao`}>
    {[0, 1, 2].map((idx) => {
      const earned = idx < stars;
      return (
        <span key={idx} className={idx === 1 ? 'mb-2 block h-16 w-16' : 'block h-12 w-12'}>
          <motion.span
            className="block h-full w-full"
            initial={earned ? (prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.2, rotate: -40 }) : false}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ ...(prefersReducedMotion ? REDUCED_FADE : POP), delay: STAR_DELAY_S + idx * STAR_STEP_S }}
          >
            <StarShape earned={earned} />
          </motion.span>
        </span>
      );
    })}
  </div>
);

/** Swallow-tail ends for the ribbon behind the nickname. */
const RIBBON_CUT = '[clip-path:polygon(0_0,100%_0,calc(100%-12px)_50%,100%_100%,0_100%,12px_50%)]';

/** The earned nickname on a red and gold ribbon with a magnifier medal. */
export const NicknameRibbon: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative mx-auto mt-6 max-w-[320px]">
    <div className={`bg-game-amber p-[3px] shadow-md ${RIBBON_CUT}`}>
      <p className={`bg-game-crimson-deep px-5 pb-2.5 pt-5 font-dossier text-ios-title-2 font-black text-balance text-game-film-frame [text-shadow:0_2px_0_var(--game-ink-primary)] ${RIBBON_CUT}`}>
        {title}
      </p>
    </div>
    <span aria-hidden="true" className="absolute -top-5 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-[3px] border-game-amber bg-game-crimson-deep text-game-amber shadow-md">
      <IoSearch className="h-5 w-5" />
    </span>
  </div>
);
