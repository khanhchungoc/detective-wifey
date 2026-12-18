import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  IoDocumentTextOutline,
  IoWarningOutline,
  IoCloseOutline,
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoFlashOutline,
  IoHeart,
  IoGlassesOutline,
  IoCallOutline,
} from 'react-icons/io5';
import characterSheet from '../../../shared/assets/contact-avatar-persona-sheet.webp';
import { ContactAvatar } from '../../../shared/ui/ContactAvatar';
import {
  CoffeeRing,
  INK_TEXT,
  INK_TEXT_SOFT,
  INK_TEXT_STRONG,
  LabelStrip,
  PaperSurface,
  Paperclip,
  RubberStamp,
  Staple,
  husbandFolderClipStyle,
} from '../../../shared/ui/DossierFolderParts';
import type { AppDefinition } from '../../../shared/contracts/app-contracts';
import {
  clampPageIndex,
  coverFlowCardOpacity,
  coverFlowCardTransform,
  coverFlowCardZIndex,
  useCoverFlowPager,
} from '../../../shared/gestures/useCoverFlowPager';
import { useSwipeBack } from '../../../shared/gestures/useSwipeBack';
import '../notebook.css';
import type { ConfrontationPreflightInfo, SuspectOnBoard } from '../confrontationEngine';

export const CONFRONTATION_LABELS = ['Vào việc'] as const;

const EVIDENCE_CARD_WIDTH_PCT = 88;
const SWIPE_DISTANCE_PX = 36;
const SWIPE_VELOCITY_PX_PER_MS = 0.35;
const SWIPE_MIN_FLICK_PX = 18;

/** Computes horizontal track offset percentage so neighboring peeking cards stay framed without DOM reads. */
export function getDeckTrackOffsetPct(index: number, count: number): number {
  if (count <= 1 || index <= 0) return 0;
  if (index >= count - 1) return -(count * EVIDENCE_CARD_WIDTH_PCT - 100);
  return -(index * EVIDENCE_CARD_WIDTH_PCT - (100 - EVIDENCE_CARD_WIDTH_PCT) / 2);
}

/** Evaluates a horizontal drag distance and duration into a deck slide delta (-1, 0, or 1). */
export function resolveSwipeStep(dx: number, elapsedMs: number): -1 | 0 | 1 {
  const absDx = Math.abs(dx);
  const isFlick =
    elapsedMs > 0 &&
    absDx >= SWIPE_MIN_FLICK_PX &&
    absDx / elapsedMs >= SWIPE_VELOCITY_PX_PER_MS;
  if (absDx < SWIPE_DISTANCE_PX && !isFlick) return 0;
  return dx < 0 ? 1 : -1;
}

interface EvidenceSwipeDeckProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  renderCard: (item: T) => React.ReactNode;
}

/**
 * Swipeable dark-mode card deck for linked evidence items with zero-reflow pointer tracking.
 */
function EvidenceSwipeDeck<T>({ items, getKey, renderCard }: EvidenceSwipeDeckProps<T>) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lockedAxis: 'x' | 'y' | null;
    currentDx: number;
  } | null>(null);

  const totalItems = items.length;
  const safeIndex = Math.min(activeIndex, Math.max(0, totalItems - 1));
  const baseOffsetPct = getDeckTrackOffsetPct(safeIndex, totalItems);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  const commitOffset = (index: number) => {
    const clamped = Math.max(0, Math.min(totalItems - 1, index));
    if (trackRef.current) {
      trackRef.current.style.transition = '';
      trackRef.current.style.transform = `translate3d(${getDeckTrackOffsetPct(clamped, totalItems)}%, 0, 0)`;
    }
    setActiveIndex(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (totalItems <= 1 || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lockedAxis: null,
      currentDx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.lockedAxis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        drag.lockedAxis = 'y';
        dragRef.current = null;
        return;
      }
      drag.lockedAxis = 'x';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic or detached pointers.
      }
    }

    const atStartEdge = safeIndex === 0 && dx > 0;
    const atEndEdge = safeIndex === totalItems - 1 && dx < 0;
    const resistedDx = atStartEdge || atEndEdge ? dx * 0.25 : dx;
    drag.currentDx = Math.max(-220, Math.min(220, resistedDx));

    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        const active = dragRef.current;
        if (!active || !trackRef.current) return;
        trackRef.current.style.transition = 'none';
        trackRef.current.style.transform = `translate3d(calc(${baseOffsetPct}% + ${active.currentDx}px), 0, 0)`;
      });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors when capture was not held.
    }

    if (drag.lockedAxis === 'x') {
      const elapsed = performance.now() - drag.startTime;
      const step = cancelled ? 0 : resolveSwipeStep(e.clientX - drag.startX, elapsed);
      commitOffset(safeIndex + step);
    }
    dragRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (totalItems <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitOffset(safeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitOffset(safeIndex + 1);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-sans text-ios-caption-2 font-bold uppercase tracking-[0.12em] text-slate-300">
          Bằng chứng liên kết
        </h4>
        {totalItems > 1 && (
          <div className="flex items-center">
            <span className="pointer-events-none -mr-2 font-sans text-ios-caption-2 tabular-nums text-slate-400">
              {safeIndex + 1}/{totalItems}
            </span>
            <button
              type="button"
              onClick={() => commitOffset(safeIndex - 1)}
              disabled={safeIndex === 0}
              aria-label="Bằng chứng trước"
              className="group -my-2.5 flex min-h-[44px] min-w-[44px] items-center justify-end pr-0.5 cursor-pointer disabled:opacity-35 disabled:pointer-events-none outline-none"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-700/80 bg-[#0B1119] text-slate-300 transition-colors group-hover:border-slate-500 group-hover:text-white group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[#E11D48]">
                <IoChevronBackOutline className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => commitOffset(safeIndex + 1)}
              disabled={safeIndex >= totalItems - 1}
              aria-label="Bằng chứng tiếp theo"
              className="group -my-2.5 -mr-3 flex min-h-[44px] min-w-[44px] items-center justify-start pl-0.5 cursor-pointer disabled:opacity-35 disabled:pointer-events-none outline-none"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-slate-700/80 bg-[#0B1119] text-slate-300 transition-colors group-hover:border-slate-500 group-hover:text-white group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[#E11D48]">
                <IoChevronForwardOutline className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </div>

      <div
        data-swipe-surface=""
        tabIndex={totalItems > 1 ? 0 : undefined}
        role="region"
        aria-roledescription={totalItems > 1 ? 'carousel' : undefined}
        aria-label="Thẻ bằng chứng liên kết"
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={e => finishDrag(e, false)}
        onPointerCancel={e => finishDrag(e, true)}
        className="relative overflow-hidden rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
        style={{ touchAction: totalItems > 1 ? 'pan-y' : 'auto' }}
      >
        <div
          ref={trackRef}
          className={`flex items-stretch ${
            prefersReducedMotion ? 'transition-none' : 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
          } ${totalItems > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          style={{
            transform: `translate3d(${baseOffsetPct}%, 0, 0)`,
            willChange: totalItems > 1 ? 'transform' : undefined,
          }}
        >
          {items.map(item => (
            <div
              key={getKey(item)}
              className={totalItems > 1 ? 'w-[88%] shrink-0 px-1.5 flex' : 'w-full shrink-0 flex'}
            >
              {renderCard(item)}
            </div>
          ))}
        </div>
      </div>

      {totalItems > 1 && (
        <div aria-hidden="true" className="flex items-center justify-center gap-2 pt-1">
          {items.map((item, idx) => (
            <span
              key={getKey(item)}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                idx === safeIndex ? 'w-4 bg-[#E11D48]' : 'w-1.5 bg-slate-600/80'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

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
      className={`absolute inset-y-0 left-0 right-0 mx-auto flex w-[88%] max-w-[23.5rem] flex-col select-none rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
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
          <span className={`relative ${INK_TEXT}`}>{caseCode}</span>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5">
          <Staple className="absolute left-3 top-2.5 h-3 w-8 -rotate-12" />
          <CoffeeRing className="absolute -bottom-3 -right-3 h-24 w-24 rotate-12" />

          <LabelStrip className="-rotate-1">
            <h4 className={`text-base sm:text-ios-title-3 uppercase leading-tight line-clamp-2 break-words ${INK_TEXT_STRONG}`}>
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
                  <p className="inline-flex items-center gap-1.5 font-typewriter text-ios-caption-1 leading-snug text-game-crimson-deep">
                    <IoGlassesOutline className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Vỏ bọc: &quot;{suspect.alias}&quot;</span>
                  </p>
                )}
                {suspect.unmaskedEvidenceHint && (
                  <p className={`inline-flex items-center gap-1.5 text-ios-caption-2 leading-snug ${INK_TEXT_SOFT}`}>
                    <IoCallOutline className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{suspect.unmaskedEvidenceHint}</span>
                  </p>
                )}
              </>
            ) : suspect.roleOrSubtitle ? (
              <p className={`line-clamp-1 text-ios-caption-1 leading-snug ${INK_TEXT_SOFT}`}>
                {suspect.roleOrSubtitle}
              </p>
            ) : (
              <p className={`text-ios-caption-2 leading-snug ${INK_TEXT_SOFT}`}>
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
const SuspectDossierStage: React.FC<SuspectDossierStageProps> = ({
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
        className="relative h-[clamp(360px,56dvh,470px)] w-full shrink-0 overflow-hidden px-1 pt-2 outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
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
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#141A22] text-slate-300 transition-colors hover:bg-[#1B2330] hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-30 outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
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
                  className="inline-flex min-h-[44px] min-w-[28px] items-center justify-center rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 w-6 rounded-full transition-[transform,opacity,background-color] duration-200 ${
                      isActive
                        ? 'bg-[#E11D48] scale-x-100 opacity-100'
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
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#141A22] text-slate-300 transition-colors hover:bg-[#1B2330] hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-30 outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
          >
            <IoChevronForwardOutline className="h-5 w-5" />
          </button>
        </div>
      )}

      <button
        type="button"
        data-testid="confrontation-select-suspect-cta"
        onClick={() => activeSuspect && onSelect(activeSuspect.id)}
        className="flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-[#FB7185]/40 bg-[#E11D48] px-5 py-2.5 text-center font-sans text-ios-footnote font-bold uppercase tracking-wider text-white shadow-[0_4px_14px_rgba(225,29,72,0.4)] transition-transform hover:bg-[#BE123C] active:scale-[0.98] cursor-pointer"
      >
        Chọn đối chất
      </button>
    </div>
  );
};

export interface ConfrontationConfirmModalProps {
  isOpen: boolean;
  preflight: ConfrontationPreflightInfo;
  suspectsOnBoard?: SuspectOnBoard[];
  selectedSuspectId?: string | null;
  husbandName: string;
  levelNumber?: number;
  getSourceApp?: (id: string) => Pick<AppDefinition, 'displayName' | 'icon' | 'iconAsset' | 'themeGradient'> | undefined;
  onSelectSuspect?: (suspectId: string | null) => void;
  onConfirmConfront: (suspectId?: string) => void;
  onCancel: () => void;
}

export const ConfrontationConfirmModal: React.FC<ConfrontationConfirmModalProps> = ({
  isOpen,
  preflight,
  suspectsOnBoard = [],
  selectedSuspectId,
  getSourceApp,
  husbandName,
  levelNumber = 1,
  onSelectSuspect,
  onConfirmConfront,
  onCancel,
}) => {
  const reduced = Boolean(useReducedMotion());
  const levelCode = String(levelNumber).padStart(2, '0');
  const dialogRef = useRef<HTMLDivElement>(null);
  const confrontLabel = CONFRONTATION_LABELS[0];

  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(selectedSuspectId ?? null);

  useEffect(() => {
    if (selectedSuspectId !== undefined) {
      setInternalSelectedId(selectedSuspectId);
    }
  }, [selectedSuspectId]);

  const hasSuspectList = suspectsOnBoard.length > 0;
  const currentSuspectId = selectedSuspectId !== undefined ? selectedSuspectId : internalSelectedId;
  const selectedSuspect = suspectsOnBoard.find(suspect => suspect.id === currentSuspectId);
  const isStep1 = !selectedSuspect;

  const swipeHandlers = useSwipeBack({
    onBack: isStep1 ? onCancel : (hasSuspectList ? () => handleResetSuspect() : onCancel),
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus({ preventScroll: true });
  }, [isOpen, isStep1]);

  if (!isOpen) return null;

  const {
    verifiedCluesList = [],
    verifiedStringsList = [],
  } = preflight;

  const selectedSuspectDisplayName = selectedSuspect?.displayName || '';
  const linkedBridges = verifiedStringsList.filter(item => item.isConnectedToSuspect !== false);

  const handleSelectSuspect = (id: string) => {
    setInternalSelectedId(id);
    onSelectSuspect?.(id);
  };

  const handleResetSuspect = () => {
    setInternalSelectedId(null);
    onSelectSuspect?.(null);
  };

  const handleConfirm = () => {
    if (selectedSuspect) onConfirmConfront(selectedSuspect.id);
  };

  const renderAppBadge = (appId?: string) => {
    const app = appId ? getSourceApp?.(appId) : undefined;
    if (app) {
      return (
        <span
          role="img"
          aria-label={app.displayName}
          className={`flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-game-ink/15 bg-slate-800 text-white shadow-sm bg-gradient-to-br ${app.themeGradient}`}
        >
          {app.iconAsset ? (
            <img src={app.iconAsset} alt="" className="h-full w-full object-cover" />
          ) : (
            <app.icon className="h-3 w-3" />
          )}
        </span>
      );
    }
    return <IoDocumentTextOutline aria-hidden="true" className="h-5 w-5 shrink-0 text-game-ink-secondary" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-confrontation-title"
      className="absolute inset-0 z-[75] flex items-center justify-center p-4 sm:p-5 bg-[#06080B]/88 backdrop-blur-md select-none font-sans animate-fadeIn"
      style={{ paddingTop: 'max(16px, var(--phone-system-top, 59px))' }}
      onClick={onCancel}
      {...swipeHandlers}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[560px] max-h-full flex flex-col animate-scaleUp outline-none"
        onClick={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onCancel(); } }}
      >
        {/* Main Sealed Dark Casefile Container */}
        <div className="dossier-folder-sheet relative flex min-h-0 flex-1 flex-col gap-4 sm:gap-5 overflow-y-auto overflow-x-hidden rounded-[8px] border border-[#2A3544] p-5 sm:p-6 text-[#F1F5F9]">
          <header className="flex items-center gap-2 border-b border-slate-800 pb-3 shrink-0">
            {!isStep1 && hasSuspectList && (
              <button
                type="button"
                onClick={handleResetSuspect}
                aria-label="Chọn nghi phạm khác"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-slate-300 hover:bg-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              >
                <IoChevronBackOutline className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <span className="block font-sans text-ios-caption-2 font-bold uppercase tracking-[0.14em] text-[#FB7185] truncate">
                {isStep1 ? 'HỒ SƠ NGHI PHẠM' : 'HỒ SƠ ĐỐI CHẤT'}
              </span>
              <h3
                id="confirm-confrontation-title"
                className={isStep1 ? 'text-sm sm:text-base font-bold tracking-tight text-[#F1F5F9]' : 'sr-only'}
              >
                {isStep1 ? 'Chọn nghi phạm' : 'Xác nhận đối chất'}
              </h3>
            </div>
            {!isStep1 && (
              <span
                aria-hidden="true"
                className="rounded-[2px] bg-[#E11D48] px-1.5 py-0.5 font-sans text-ios-caption-2 font-extrabold tracking-widest text-white shadow-sm"
              >
                #{levelCode}
              </span>
            )}
            <button
              type="button"
              onClick={onCancel}
              aria-label="Đóng"
              className="ml-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] text-slate-300 hover:bg-slate-800 hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
            >
              <IoCloseOutline className="h-5 w-5" />
            </button>
          </header>

          {isStep1 ? (
            hasSuspectList ? (
              <SuspectDossierStage
                suspects={suspectsOnBoard}
                reduced={reduced}
                onSelect={handleSelectSuspect}
              />
            ) : (
              <div className="py-8 px-2 text-center space-y-4">
                <p className="font-sans text-sm text-slate-400">
                  Chưa có nghi phạm. Hãy ghim một người lên bảng điều tra trước.
                </p>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] px-4 py-2 font-sans text-ios-caption-1 font-bold uppercase tracking-wider text-[#FB7185] transition-colors hover:bg-[#FB7185]/10 cursor-pointer"
                >
                  Điều tra thêm
                </button>
              </div>
            )
          ) : (
            <>
              {/* Polaroid Face-Off Linked by Red String */}
              <div className="relative flex items-center justify-center gap-2 sm:gap-3 pt-3 pb-1.5 sm:pt-3.5 sm:pb-2 shrink-0">
                {/* Horizontal Red String connecting both Polaroids */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[24%] right-[24%] top-1/2 -translate-y-1/2 flex items-center justify-center"
                >
                  <div className="h-[2px] w-full bg-[#E11D48] shadow-[0_1px_4px_rgba(225,29,72,0.5)]" />
                  <span className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-[#FDA4AF]/60 bg-[#E11D48] text-white shadow-md">
                    <IoHeart className="h-3.5 w-3.5" />
                  </span>
                </div>

                {/* Husband Polaroid */}
                <figure className="relative z-10 w-[112px] sm:w-[130px] shrink-0 -rotate-[1.8deg] rounded-[2px] border border-[#B8C4D0] bg-[#EEF2F6] p-1 pb-0 shadow-[0_8px_18px_rgba(0,0,0,0.48)]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 h-4 w-4 rounded-full border border-[#FDA4AF]/50 bg-[radial-gradient(circle_at_35%_30%,#fb7185_0%,#e11d48_55%,#881337_100%)] shadow-[1px_2px_4px_rgba(0,0,0,0.6)]"
                  />
                  <div
                    role="img"
                    aria-label={husbandName}
                    className="aspect-square w-full bg-[#090C10] shadow-inner"
                    style={{
                      backgroundImage: `url(${characterSheet})`,
                      backgroundSize: '660%',
                      backgroundPosition: '60% 31%',
                    }}
                  />
                  <figcaption className="flex min-h-[28px] items-center justify-center px-1 py-1 text-center font-sans text-xs font-bold text-slate-900">
                    {husbandName}
                  </figcaption>
                </figure>

                <div className="w-6 sm:w-9 shrink-0" aria-hidden="true" />

                {/* Suspect Polaroid (minimal: avatar + name only) */}
                <figure className="relative z-10 w-[112px] sm:w-[130px] shrink-0 rotate-[1.6deg] rounded-[2px] border border-[#B8C4D0] bg-[#EEF2F6] p-1 pb-0 shadow-[0_8px_18px_rgba(0,0,0,0.48)]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 h-4 w-4 rounded-full border border-[#FDA4AF]/50 bg-[radial-gradient(circle_at_35%_30%,#fb7185_0%,#e11d48_55%,#881337_100%)] shadow-[1px_2px_4px_rgba(0,0,0,0.6)]"
                  />
                  <div className="relative aspect-square w-full overflow-hidden bg-[#090C10]">
                    <div className="flex h-full w-full items-center justify-center">
                      <ContactAvatar
                        name={selectedSuspect?.avatarName || selectedSuspect?.displayName || selectedSuspectDisplayName}
                        shape="square"
                        size={128}
                      />
                    </div>
                  </div>
                  <figcaption className="flex min-h-[28px] items-center justify-center px-1 py-1 text-center">
                    <span className="font-sans text-xs font-bold leading-tight text-slate-900 line-clamp-2 break-words">
                      {selectedSuspectDisplayName}
                    </span>
                  </figcaption>
                </figure>
              </div>

              {/* Evidence Linkage Summary (tactile archival slips in swipeable deck) */}
              <section className="shrink-0 border-t border-dashed border-slate-700/80 pt-4 sm:pt-5">
                {linkedBridges.length > 0 ? (
                  <EvidenceSwipeDeck
                    key={`bridges-${currentSuspectId ?? 'none'}`}
                    items={linkedBridges}
                    getKey={bridge => bridge.id}
                    renderCard={bridge => {
                      const isRedHighlight = bridge.isSmokingGun || bridge.relationship === 'contradicts_alibi';
                      const slipLabel =
                        bridge.relationship === 'contradicts_alibi'
                          ? 'Phản bác ngoại phạm'
                          : bridge.isSmokingGun
                            ? 'Đối chiếu then chốt'
                            : 'Mắt xích chứng cứ';
                      return (
                        <article className="dossier-evidence-card relative w-full overflow-hidden rounded-[3px] border border-game-paper-border px-3.5 pb-3.5 pt-3 text-game-ink sm:px-4 sm:pb-4">
                          <PaperSurface worn />
                          <Staple className="pointer-events-none absolute left-3 top-2.5 h-2.5 w-7 -rotate-6 opacity-90" />

                          <div className="relative flex items-center justify-between gap-2 border-b border-game-paper-border/75 pb-2 pl-8">
                            <span className="font-typewriter text-ios-caption-2 uppercase tracking-[0.08em] text-game-ink-secondary">
                              {slipLabel}
                            </span>
                            <RubberStamp
                              tone={isRedHighlight ? 'red' : 'slate'}
                              className="shrink-0 -rotate-2 bg-game-paper/75 px-1.5 py-0.5 tracking-wider"
                            >
                              {bridge.relationshipLabel || 'Mắt xích liên kết'}
                            </RubberStamp>
                          </div>

                          <div className="relative mt-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              {renderAppBadge(bridge.sourceApp)}
                              <span className="min-w-0 flex-1 font-sans text-ios-footnote font-semibold text-game-ink line-clamp-2 break-words">
                                {bridge.sourceTitle}
                              </span>
                            </div>

                            <div aria-hidden="true" className="my-1 flex w-5 justify-center">
                              {bridge.relationship === 'contradicts_alibi' ? (
                                <IoFlashOutline className="h-3 w-3 text-game-crimson-deep" />
                              ) : (
                                <span
                                  className={`h-2.5 w-[1.5px] rounded-full ${
                                    bridge.isSmokingGun ? 'bg-game-crimson-deep/75' : 'bg-game-ink/30'
                                  }`}
                                />
                              )}
                            </div>

                            <div className="flex min-w-0 items-center gap-2.5">
                              {renderAppBadge(bridge.targetApp)}
                              <span className="min-w-0 flex-1 font-sans text-ios-footnote font-semibold text-game-ink line-clamp-2 break-words">
                                {bridge.targetTitle}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    }}
                  />
                ) : verifiedCluesList.length > 0 ? (
                  <EvidenceSwipeDeck
                    key={`clues-${currentSuspectId ?? 'none'}`}
                    items={verifiedCluesList}
                    getKey={clue => clue.id}
                    renderCard={clue => (
                      <article className="dossier-evidence-card relative flex w-full items-start gap-2.5 overflow-hidden rounded-[3px] border border-game-paper-border px-3.5 pb-3.5 pt-5 text-game-ink sm:px-4 sm:pb-4">
                        <PaperSurface worn />
                        <Staple className="pointer-events-none absolute left-3 top-2 h-2.5 w-7 -rotate-6 opacity-90" />
                        <span className="relative mt-0.5">{renderAppBadge(clue.sourceApp)}</span>
                        <div className="relative min-w-0 flex-1">
                          <h5 className="font-sans text-ios-footnote font-semibold text-game-ink line-clamp-1 break-words">
                            {clue.title}
                          </h5>
                          {clue.snippet && (
                            <p className="mt-1 line-clamp-2 break-words font-sans text-ios-caption-1 text-game-ink-secondary">
                              {clue.snippet}
                            </p>
                          )}
                        </div>
                      </article>
                    )}
                  />
                ) : (
                  <div className="space-y-3">
                    <h4 className="font-sans text-ios-caption-2 font-bold uppercase tracking-[0.12em] text-slate-300">
                      Bằng chứng liên kết
                    </h4>
                    <p className="rounded-[6px] border border-dashed border-slate-700 bg-[#0B1119]/80 px-4 py-4 text-center font-sans text-ios-caption-1 text-slate-400">
                      Chưa có mắt xích chứng cứ nào được xác thực.
                    </p>
                  </div>
                )}
              </section>

              {preflight.successRate < 100 && (
                <p
                  role="alert"
                  className="flex items-center justify-center gap-2 rounded-[4px] border border-dashed border-[#E11D48]/55 bg-[#E11D48]/12 px-3.5 py-2.5 font-sans text-ios-caption-2 font-semibold text-[#FDA4AF] shrink-0"
                >
                  <IoWarningOutline aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" />
                  {levelNumber === 0
                    ? 'Màn hướng dẫn: Chưa đủ chứng cứ sẽ không mất lượt nghi ngờ.'
                    : 'Đối chất thất bại: mất 1 lượt nghi ngờ.'}
                </p>
              )}

              <footer className="flex flex-col items-center gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  data-testid="confrontation-confirm-cta"
                  onClick={handleConfirm}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-[4px] border border-[#FB7185]/40 bg-[#E11D48] px-5 py-3 text-center font-sans text-ios-footnote font-bold uppercase tracking-wider text-white shadow-[0_4px_14px_rgba(225,29,72,0.4)] transition-transform hover:bg-[#BE123C] active:scale-[0.98] cursor-pointer"
                >
                  <span>{confrontLabel.toLocaleUpperCase('vi')}!</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] px-4 py-2 font-sans text-ios-caption-2 font-bold uppercase tracking-wider text-slate-400 transition-colors hover:bg-slate-800/60 hover:text-slate-200 cursor-pointer"
                >
                  Điều tra thêm
                </button>
              </footer>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
