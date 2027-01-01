import React from 'react';
import { motion } from 'motion/react';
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

/** The earned nickname, marked with a hand-drawn highlighter stroke like a note on a case file. */
export const NicknameHighlight: React.FC<{ title: string }> = ({ title }) => (
  <p className="mx-auto mt-5 max-w-[320px] text-balance font-dossier text-ios-title-1 font-black text-game-ink">
    {/* The clone makes each wrapped line get its own stroke. */}
    <span className="box-decoration-clone px-2 [background:linear-gradient(177deg,transparent_46%,var(--game-highlighter)_47%,var(--game-highlighter)_90%,transparent_91%)]">
      {title}
    </span>
  </p>
);
