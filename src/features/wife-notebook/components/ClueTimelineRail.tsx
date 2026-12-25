import React from 'react';
import {
  IoExpandOutline,
  IoImageOutline,
  IoLocate,
  IoLocationSharp,
  IoTrashOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { CauGiayRouteMapPreview } from '../../../shared/ui/CauGiayRouteMapPreview';
import { EvidenceSnippet } from '../../../shared/ui/EvidenceSnippet';
import { EvidenceMediaFrame } from './EvidenceMediaFrame';
import { hasDecisiveFact, type CardKind } from './board/cardKind';
import { EntryContent } from './board/EntryContent';
import type { TimelineEntryItem } from './board/timelineEntries';

export {
  parseNodeToTimelineEntries,
  parsePinnedMessageToTimelineEntry,
  resolveEntryDirection,
  type ClueDirection,
  type TimelineEntryItem,
} from './board/timelineEntries';

const LONG_ENTRY_MAX_LINES = 3;
const LONG_ENTRY_CHARS_PER_LINE = 24;
const LONG_ENTRY_MAX_CHARS = 96;

/**
 * Determines whether a timeline entry is long enough to be clamped on compact corkboard cards.
 */
export function isLongTimelineEntry(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return false;
  if (trimmed.length > LONG_ENTRY_MAX_CHARS) return true;
  const lines = trimmed.split('\n');
  if (lines.length > LONG_ENTRY_MAX_LINES) return true;
  const estimatedVisualLines = lines.reduce(
    (sum, line) => sum + Math.max(1, Math.ceil(line.trim().length / LONG_ENTRY_CHARS_PER_LINE)),
    0,
  );
  return estimatedVisualLines > LONG_ENTRY_MAX_LINES + 1;
}

interface ClueTimelineRailProps {
  entries: TimelineEntryItem[];
  isSelected?: boolean;
  onDeleteItem?: (id: string) => void;
  truncateLongEntries?: boolean;
  onInspectEntry?: (entryId: string) => void;
  relaxed?: boolean;
  hideEntryMedia?: boolean;
  className?: string;
  /** Typed board cards print their entries differently; the reader modal keeps the plain layout. */
  variant?: CardKind;
  contactName?: string;
}

/**
 * Reusable vertical timeline rail component for clue cards.
 * Features:
 * - Left-hand vertical timeline axis (connecting line + bullet dots).
 * - Pink dot and pink ↙ arrow for incoming items.
 * - Gray dot and gray ↗ arrow for outgoing items.
 * - Two-tier layout:
 *     Tier 1: timestamp + directional arrow (e.g. `24/09 · 10:05 ↗`)
 *     Tier 2: message body / narrative content
 * - Optional clamping for long entries with a click-to-inspect trigger
 * - Item delete buttons only when more than one item remains
 */
export const ClueTimelineRail: React.FC<ClueTimelineRailProps> = ({
  entries,
  isSelected = false,
  onDeleteItem,
  truncateLongEntries = false,
  onInspectEntry,
  relaxed = false,
  hideEntryMedia = false,
  className = '',
  variant = 'paper',
  contactName,
}) => {
  if (!entries || entries.length === 0) return null;

  return (
    <div className={`relative pl-4 ${relaxed ? 'space-y-3' : 'space-y-2.5'} ${className}`}>
      {/* Vertical Timeline Axis Line */}
      <div
        className="absolute left-[4.5px] top-2 bottom-2 w-[1px] bg-game-ink/20 pointer-events-none rounded-full"
        aria-hidden="true"
      />

      {entries.map((entry) => {
        const isIncoming = entry.direction === 'incoming';
        const arrow = isIncoming ? '↙' : '↗';
        const dotColorClass = isIncoming
          ? 'bg-game-crimson-deep ring-[1.5px] ring-game-crimson-deep/25'
          : 'bg-game-ink-secondary ring-[1.5px] ring-game-ink-secondary/25';
        const arrowColorClass = isIncoming
          ? 'text-game-crimson-deep'
          : 'text-game-ink-secondary';
        const typed = !relaxed && variant !== 'paper' ? variant : null;
        const decisive = hasDecisiveFact(entry.content);
        // Typed printouts clamp only prose; a chat line with a number stays whole.
        const shouldTruncate = !entry.rideRoute && truncateLongEntries && isLongTimelineEntry(entry.content)
          && (typed === 'shipping' || (typed !== 'receipt' && typed !== 'call' && !decisive));

        return (
          <div
            key={entry.id}
            data-timeline-entry-id={entry.id}
            className={`relative group text-left min-w-0 ${onDeleteItem && entries.length > 1 ? 'pr-5' : ''}`}
          >
            {/* Compact Timeline Bullet Dot */}
            <span
              aria-hidden="true"
              className={`absolute -left-[14.5px] top-[3.5px] h-1.5 w-1.5 rounded-full transition-transform duration-150 ${dotColorClass}`}
            />

            {/* Tier 1: Timestamp & Direction Arrow */}
            {entry.timestampText && (
              <div className="flex items-center gap-1 leading-none mb-0.5">
                <span className="text-ios-caption-1 text-game-ink-secondary">
                  {entry.timestampText}
                </span>
                <span
                  className={`text-ios-caption-1 select-none ${arrowColorClass}`}
                  aria-label={isIncoming ? 'Tin đến' : 'Tin đi'}
                  title={isIncoming ? 'Đến' : 'Đi'}
                >
                  {arrow}
                </span>
              </div>
            )}

            {/* Inline Media Preview (compact 4:3 thumbnail on board, full playable/uncropped media in relaxed modal) */}
            {!hideEntryMedia && entry.media?.imageSrc && (
              relaxed ? (
                <div className="my-2 overflow-hidden rounded-[4px] border border-game-paper-border bg-game-backdrop p-1">
                  <EvidenceMediaFrame
                    {...entry.media}
                    label={entry.content || 'Chứng cứ hình ảnh'}
                    clipIdPrefix={`relaxed-${entry.id}`}
                    fit="contain"
                    interactiveVideo
                    className="rounded-[2px]"
                  />
                </div>
              ) : (() => {
                const mediaThumbContent = (
                  <>
                    <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-[2px] bg-game-backdrop">
                      <EvidenceMediaFrame
                        {...entry.media}
                        label={entry.content || 'Tệp đính kèm'}
                        clipIdPrefix={`inline-${entry.id}`}
                        fit="cover"
                        compactBadge
                      />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1 font-sans text-ios-caption-1 font-semibold text-game-ink">
                        {entry.media.isVideo ? (
                          <>
                            <IoVideocamOutline className="h-3 w-3 shrink-0 text-game-crimson-deep" aria-hidden="true" />
                            <span className="truncate tabular-nums">
                              {entry.media.videoDuration || 'Video'}
                            </span>
                          </>
                        ) : (
                          <>
                            <IoImageOutline className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />
                            <span className="truncate">Ảnh</span>
                          </>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-0.5 font-sans text-ios-caption-1 font-medium text-game-crimson-deep">
                        <IoExpandOutline className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">Xem</span>
                      </div>
                    </div>
                  </>
                );
                return onInspectEntry ? (
                  <button
                    type="button"
                    data-inline-media={entry.id}
                    aria-label={entry.media.isVideo ? `Xem video: ${entry.media.videoDuration || 'Video'}` : 'Xem ảnh đính kèm'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectEntry(entry.id);
                    }}
                    className="mt-1 mb-1 flex w-full items-center gap-1.5 rounded-[3px] border border-game-paper-border bg-game-paper p-1 text-left transition-colors hover:border-game-crimson-deep/60 active:scale-[0.98] cursor-pointer"
                  >
                    {mediaThumbContent}
                  </button>
                ) : (
                  <div
                    data-inline-media={entry.id}
                    className="mt-1 mb-1 flex w-full items-center gap-1.5 rounded-[3px] border border-game-paper-border bg-game-paper p-1 text-left"
                  >
                    {mediaThumbContent}
                  </div>
                );
              })()
            )}

            {/* Tier 2: Ride-Hailing Route Map + Concise 1-Line Pickup/Dropoff OR Narrative Content Text */}
            {entry.rideRoute ? (
              <div className={relaxed ? 'mt-1.5 space-y-1.5' : 'mt-1 space-y-1'}>
                {relaxed ? (
                  <div
                    data-relaxed-ride-map={entry.id}
                    className="overflow-hidden rounded-[4px] border border-game-paper-border bg-game-paper-slip"
                  >
                    <CauGiayRouteMapPreview
                      route={entry.rideRoute.route}
                      pickupLabel={entry.rideRoute.pickupLabel}
                      dropoffLabel={entry.rideRoute.dropoffLabel}
                      variant="relaxed"
                    />
                  </div>
                ) : onInspectEntry ? (
                  <button
                    type="button"
                    data-inline-ride-map={entry.id}
                    aria-label="Xem bản đồ lộ trình đầy đủ"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectEntry(entry.id);
                    }}
                    className="block w-full overflow-hidden rounded-[3px] border border-game-paper-border bg-game-paper-slip text-left transition-colors hover:border-game-crimson-deep/60 active:scale-[0.99] cursor-pointer"
                  >
                    <CauGiayRouteMapPreview
                      route={entry.rideRoute.route}
                      pickupLabel={entry.rideRoute.pickupLabel}
                      dropoffLabel={entry.rideRoute.dropoffLabel}
                      variant="compact"
                    />
                  </button>
                ) : (
                  <div
                    data-inline-ride-map={entry.id}
                    className="overflow-hidden rounded-[3px] border border-game-paper-border bg-game-paper-slip"
                  >
                    <CauGiayRouteMapPreview
                      route={entry.rideRoute.route}
                      pickupLabel={entry.rideRoute.pickupLabel}
                      dropoffLabel={entry.rideRoute.dropoffLabel}
                      variant="compact"
                    />
                  </div>
                )}

                <div className={`space-y-0.5 text-ios-footnote text-game-ink`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <IoLocate
                      aria-hidden="true"
                      className={`${relaxed ? 'h-3.5 w-3.5' : 'h-3 w-3'} shrink-0 text-game-ink-secondary`}
                    />
                    <span className="sr-only">Điểm đón: </span>
                    <span className="min-w-0 flex-1 break-words" title={entry.rideRoute.pickupLabel}>
                      {entry.rideRoute.pickupLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <IoLocationSharp
                      aria-hidden="true"
                      className={`${relaxed ? 'h-3.5 w-3.5' : 'h-3 w-3'} shrink-0 text-game-crimson-deep`}
                    />
                    <span className="sr-only">Điểm đến: </span>
                    <span className="min-w-0 flex-1 break-words" title={entry.rideRoute.dropoffLabel}>
                      {entry.rideRoute.dropoffLabel}
                    </span>
                  </div>
                </div>
              </div>
            ) : entry.content.trim() && typed ? (
              <EntryContent
                kind={typed}
                content={entry.content}
                outgoing={!isIncoming}
                sender={entry.sender}
                contactName={contactName}
                clamp={shouldTruncate}
              />
            ) : entry.content.trim() ? (
              <p
                className={`text-ios-footnote text-game-ink break-words whitespace-pre-line ${
                  shouldTruncate && !entry.fieldIconsEnabled ? 'line-clamp-3' : ''
                }`}
              >
                <EvidenceSnippet
                  text={entry.content}
                  fieldIconsEnabled={entry.fieldIconsEnabled}
                  maxLines={shouldTruncate ? LONG_ENTRY_MAX_LINES : undefined}
                />
              </p>
            ) : null}

            {shouldTruncate && onInspectEntry && (
              <button
                type="button"
                aria-label="Xem đầy đủ nội dung"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectEntry(entry.id);
                }}
                className="relative mt-0.5 inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0.5 -ml-1 text-ios-caption-1 font-medium text-game-crimson-deep hover:bg-game-crimson-deep/10 active:scale-95 transition-colors cursor-pointer before:absolute before:-inset-1.5"
              >
                <span>... Xem thêm</span>
              </button>
            )}

            {/* Delete button for individual item */}
            {onDeleteItem && entries.length > 1 && (
              <button
                type="button"
                aria-label="Xóa mục"
                title="Xóa mục"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteItem(entry.id);
                }}
                className={`absolute right-0 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-game-ink-secondary hover:text-game-crimson-deep hover:bg-game-crimson-deep/10 transition-colors active:scale-90 cursor-pointer before:absolute before:-inset-1.5 ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto'
                }`}
              >
                <IoTrashOutline className="text-ios-footnote" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

