import React, { useState } from 'react';
import {
  IoCallOutline,
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoGlassesOutline,
} from 'react-icons/io5';
import { ContactAvatar } from '../../../../shared/ui/ContactAvatar';
import { CoffeeRing, LabelStrip, PaperSurface, Paperclip, RubberStamp, Staple, husbandFolderClipStyle } from '../../../../shared/ui/DossierFolderParts';
import { PAPER_TEXT, PAPER_TEXT_SOFT, PAPER_TEXT_STRONG } from '../../paperText';
import {
  clampPageIndex,
  coverFlowCardOpacity,
  coverFlowCardTransform,
  coverFlowCardZIndex,
  useCoverFlowPager,
} from '../../../../shared/gestures/useCoverFlowPager';
import type { SuspectOnBoard } from '../../confrontationEngine';

interface SuspectDossierCardProps {
  suspect: SuspectOnBoard;
  index: number;
  offset: number;
  isActive: boolean;
  reduced: boolean;
  cardRef: (el: HTMLDivElement | null) => void;
  onActivate: () => void;
}

/**
 * Manila suspect dossier folder with top-left index tab, clipped photo, and forensic stamp.
 */
const SuspectDossierCard: React.FC<SuspectDossierCardProps> = ({
  suspect,
  index,
  offset,
  isActive,
  reduced,
  cardRef,
  onActivate,
}) => {
  const photoName = suspect.avatarName || suspect.displayName;
  const caseCode = `HỒ SƠ #${String(index + 1).padStart(2, '0')}`;
  const showUnmaskedAlias =
    Boolean(suspect.isUnmasked) &&
    Boolean(suspect.alias) &&
    suspect.alias!.trim().toLowerCase() !== suspect.displayName.trim().toLowerCase();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivate();
    }
  };

  return (
    <div
      ref={cardRef}
      role={isActive ? 'button' : undefined}
      tabIndex={isActive ? 0 : -1}
      aria-label={isActive ? `Chọn hồ sơ ${suspect.displayName}` : undefined}
      data-suspect-polaroid={suspect.id}
      data-suspect-dossier={suspect.id}
      onClick={onActivate}
      onKeyDown={isActive ? handleKeyDown : undefined}
      style={{
        transform: coverFlowCardTransform(offset, reduced),
        opacity: coverFlowCardOpacity(offset, reduced),
        zIndex: coverFlowCardZIndex(offset),
        backfaceVisibility: 'hidden',
      }}
      className={`absolute inset-y-0 left-0 right-0 mx-auto flex w-[88%] max-w-[23.5rem] flex-col select-none rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-game-crimson ${
        isActive ? 'cursor-pointer' : ''
      }`}
    >
      {/* Soft ambient shadow behind the unified cardstock folder body */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[2px] bottom-[2px] top-[34px] rounded-[4px] shadow-[0_16px_30px_-10px_rgba(0,0,0,0.72)]"
      />

      {/* Tab and folder body are one continuous clipped cardstock sheet */}
      <div
        style={husbandFolderClipStyle(index)}
        className="relative flex min-h-0 flex-1 flex-col rounded-[4px] bg-game-manila"
      >
        <PaperSurface />

        <div
          data-case-folder-tab="true"
          className="relative flex h-8 w-[44%] min-w-[7.25rem] shrink-0 items-center justify-center px-3 text-ios-caption-1 uppercase tracking-wider text-game-ink"
        >
          <span className={`relative ${PAPER_TEXT}`}>{caseCode}</span>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5">
          <Staple className="absolute left-3 top-2.5 h-3 w-8 -rotate-12" />
          <CoffeeRing className="absolute -bottom-3 -right-3 h-24 w-24 rotate-12" />

          <LabelStrip className="-rotate-1">
            <h4 className={`text-base sm:text-ios-title-3 uppercase leading-tight line-clamp-2 break-words ${PAPER_TEXT_STRONG}`}>
              {suspect.displayName}
            </h4>
          </LabelStrip>

          <div className="relative flex min-h-0 flex-1 items-center justify-center py-1">
            <figure className="relative -rotate-2 rounded-[2px] bg-game-film-frame p-1.5 shadow-md h-full max-h-[220px] sm:max-h-[260px] aspect-square">
              <div className="relative h-full w-full overflow-hidden bg-game-backdrop">
                <ContactAvatar name={photoName} shape="square" fluid />
              </div>
              <Paperclip className="absolute -top-5 right-3 z-10 h-11 w-5" />
            </figure>

            <RubberStamp
              tone="red"
              className="absolute bottom-1 right-0 -rotate-12 bg-game-paper/40"
            >
              Nghi phạm
            </RubberStamp>
          </div>

          <div className="relative flex shrink-0 flex-col gap-1">
            {suspect.isUnmasked ? (
              <>
                {showUnmaskedAlias && (
                  <p className="inline-flex items-center gap-1.5 font-sans text-ios-caption-1 leading-snug text-game-crimson-deep">
                    <IoGlassesOutline className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Vỏ bọc: &quot;{suspect.alias}&quot;</span>
                  </p>
                )}
                {suspect.unmaskedEvidenceHint && (
                  <p className={`inline-flex items-center gap-1.5 text-ios-caption-2 leading-snug ${PAPER_TEXT_SOFT}`}>
                    <IoCallOutline className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{suspect.unmaskedEvidenceHint}</span>
                  </p>
                )}
              </>
            ) : suspect.roleOrSubtitle ? (
              <p className={`line-clamp-1 text-ios-caption-1 leading-snug ${PAPER_TEXT_SOFT}`}>
                {suspect.roleOrSubtitle}
              </p>
            ) : (
              <p className={`text-ios-caption-2 leading-snug ${PAPER_TEXT_SOFT}`}>
                Chạm hồ sơ để chọn đối chất
              </p>
            )}
          </div>
        </div>

        <span
          aria-hidden="true"
          style={{ opacity: isActive ? 0 : 0.45 }}
          className="pointer-events-none absolute inset-0 bg-game-backdrop transition-opacity duration-300"
        />
      </div>
    </div>
  );
};

interface SuspectDossierStageProps {
  suspects: SuspectOnBoard[];
  reduced: boolean;
  onSelect: (suspectId: string) => void;
}

/**
 * Horizontally swipeable 3D cover-flow dossier stage for selecting a suspect to confront.
 */
export const SuspectDossierStage: React.FC<SuspectDossierStageProps> = ({
  suspects,
  reduced,
  onSelect,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = clampPageIndex(activeIndex, suspects.length);
  const activeSuspect = suspects[safeIndex] ?? suspects[0];
  const canCycle = suspects.length > 1;

  const pager = useCoverFlowPager({
    index: safeIndex,
    total: suspects.length,
    reduced,
    strideRatio: 0.69,
    onIndexChange: setActiveIndex,
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canCycle) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pager.goTo(safeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      pager.goTo(safeIndex + 1);
    }
  };

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div
        ref={pager.surfaceRef}
        {...pager.handlers}
        data-swipe-surface=""
        role="region"
        aria-roledescription={canCycle ? 'carousel' : undefined}
        aria-label="Hồ sơ nghi phạm"
        tabIndex={canCycle ? 0 : undefined}
        onKeyDown={handleKeyDown}
        style={{ touchAction: canCycle ? 'none' : 'pan-y', perspective: reduced ? undefined : '1100px' }}
        className="relative h-[clamp(360px,56dvh,470px)] w-full shrink-0 overflow-hidden px-1 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
      >
        {suspects.map((suspect, idx) => (
          <SuspectDossierCard
            key={suspect.id}
            suspect={suspect}
            index={idx}
            offset={idx - safeIndex}
            isActive={idx === safeIndex}
            reduced={reduced}
            cardRef={pager.registerCard(idx)}
            onActivate={() => {
              if (pager.consumeDragClick()) return;
              if (idx === safeIndex) {
                onSelect(suspect.id);
              } else {
                pager.goTo(idx);
              }
            }}
          />
        ))}
      </div>

      {canCycle && (
        <div className="mx-auto flex w-full max-w-sm items-center justify-between gap-2 px-2">
          <button
            type="button"
            onClick={() => pager.goTo(safeIndex - 1)}
            disabled={safeIndex === 0}
            aria-label="Nghi phạm trước"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-dossier text-slate-300 transition-colors hover:bg-game-elevated hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-30 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
          >
            <IoChevronBackOutline className="h-5 w-5" />
          </button>

          <div className="flex items-center justify-center" role="tablist" aria-label="Danh sách nghi phạm">
            {suspects.map((suspect, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={suspect.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Hồ sơ ${idx + 1}: ${suspect.displayName}`}
                  onClick={() => pager.goTo(idx)}
                  className="inline-flex min-h-[44px] min-w-[28px] items-center justify-center rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 w-6 rounded-full transition-[transform,opacity,background-color] duration-200 ${
                      isActive
                        ? 'bg-game-crimson scale-x-100 opacity-100'
                        : 'bg-slate-500 scale-x-50 opacity-50'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => pager.goTo(safeIndex + 1)}
            disabled={safeIndex === suspects.length - 1}
            aria-label="Nghi phạm tiếp theo"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-game-dossier text-slate-300 transition-colors hover:bg-game-elevated hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-30 outline-none focus-visible:ring-2 focus-visible:ring-game-crimson"
          >
            <IoChevronForwardOutline className="h-5 w-5" />
          </button>
        </div>
      )}

      <button
        type="button"
        data-testid="confrontation-select-suspect-cta"
        onClick={() => activeSuspect && onSelect(activeSuspect.id)}
        className="flex min-h-[44px] w-full items-center justify-center rounded-[4px] bg-game-crimson px-5 py-2.5 text-center font-sans text-ios-footnote font-bold uppercase tracking-wider text-white transition-transform hover:bg-game-crimson-deep active:scale-[0.98] cursor-pointer"
      >
        Chọn đối chất
      </button>
    </div>
  );
};
