import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PaperSurface, Staple } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_STRONG } from '../../paperText';
import { NARRATIVE_OUT, REDUCED_FADE, SNAP } from '../../confrontationMotion';
import type { ProofCard } from '../../confrontationProof';

const ProofSlip: React.FC<{ card: ProofCard }> = ({ card }) => {
  const AppIcon = card.sourceAppIcon;
  return (
    <div className="relative rounded-[2px] bg-game-paper px-2.5 pt-3 pb-2.5 shadow-lg">
      <PaperSurface worn={false} />
      <Staple className="absolute -top-1 left-1/2 h-3 w-9 -translate-x-1/2" />
      {/* Icon floats so the second title line gets the full slip width. */}
      <div className="relative flow-root">
        {card.sourceAppIconAsset ? (
          <img src={card.sourceAppIconAsset} alt={card.sourceAppName ?? ''} className="float-left mr-1 mt-px h-3 w-3 rounded-[3px]" />
        ) : (
          AppIcon && <AppIcon className="float-left mr-1 h-3 w-3 text-game-ink" />
        )}
        <p className={`${PAPER_TEXT_STRONG} max-h-[1.625rem] overflow-hidden break-words text-ios-caption-2`}>{card.title}</p>
      </div>
      {card.sharedFact && (
        <p
          data-testid="confrontation-proof-fact"
          className={`${PAPER_TEXT_STRONG} relative mt-0.5 break-all text-ios-subheadline !text-game-crimson-deep`}
        >
          {card.sharedFact}
        </p>
      )}
      <div className="relative mt-0.5 flex items-start gap-1">
        {card.imageSrc && <img src={card.imageSrc} alt="" className="h-7 w-7 shrink-0 object-cover" />}
        {card.snippet && (
          <p className={`${PAPER_TEXT} ${card.sharedFact ? 'line-clamp-1' : 'line-clamp-2'} min-w-0 break-words text-ios-caption-2`}>
            {card.snippet}
          </p>
        )}
      </div>
    </div>
  );
};

/** Proof slips at the two table corners, hanging over the transcript edge, so face and hands stay clear. */
export const EvidenceTable: React.FC<{ cards: readonly ProofCard[]; prefersReducedMotion: boolean }> = ({
  cards,
  prefersReducedMotion,
}) => (
  <div className="pointer-events-none absolute inset-x-3 -bottom-3 z-[21] flex items-end justify-between gap-2">
    <AnimatePresence>
      {cards.map((card, index) => {
        const tilt = index === 0 ? -3 : 2;
        const offY = prefersReducedMotion ? 0 : 28;
        return (
          <motion.div
            key={card.nodeId}
            data-testid="confrontation-proof-card"
            className="w-[36%] max-w-[148px]"
            initial={{ opacity: 0, y: offY, rotate: tilt }}
            animate={{ opacity: 1, y: 0, rotate: tilt, transition: prefersReducedMotion ? REDUCED_FADE : SNAP }}
            exit={{ opacity: 0, transition: prefersReducedMotion ? REDUCED_FADE : NARRATIVE_OUT }}
          >
            <ProofSlip card={card} />
          </motion.div>
        );
      })}
    </AnimatePresence>
  </div>
);
