import React from 'react';

/** Divorce papers: document, signature line and pen. */
export const DivorcePapersArt: React.FC<{ className?: string }> = ({ className }) => (
  <svg aria-hidden="true" viewBox="0 0 48 56" fill="none" className={className} strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 4h26l8 8v40H6z" className="fill-game-film-frame stroke-game-ink" strokeWidth="2" />
    <path d="M32 4v8h8" className="stroke-game-ink" strokeWidth="2" />
    <path d="M12 18h20M12 25h22M12 32h16" className="stroke-game-ink-secondary" strokeWidth="2" />
    <path d="M11 45h22" className="stroke-game-ink" strokeWidth="1.5" strokeDasharray="3 3" />
    <path d="M12 43c3-6 5-4 5-1s3-4 5-1 3 1 4 0" className="stroke-game-crimson-deep" strokeWidth="1.6" />
    <path d="M45 24L31 43l-3 5 5-3 15-19z" className="fill-game-ink stroke-game-ink" strokeWidth="1.5" />
  </svg>
);

/** Wedding ring with a small stone. */
export const WeddingRingArt: React.FC<{ className?: string }> = ({ className }) => (
  <svg aria-hidden="true" viewBox="0 0 48 56" fill="none" className={className} strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="24" cy="51" rx="15" ry="2.5" className="fill-game-ink/15" />
    <circle cx="24" cy="34" r="15" className="stroke-game-manila-edge" strokeWidth="6" />
    <circle cx="24" cy="34" r="15" className="stroke-game-amber" strokeWidth="3.5" />
    <path d="M17 13l4-6h6l4 6-7 8z" className="fill-game-paper-slip stroke-game-ink" strokeWidth="1.8" />
    <path d="M17 13h14M21 7l3 14 3-14" className="stroke-game-ink-secondary" strokeWidth="1" />
  </svg>
);
