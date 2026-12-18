import React from 'react';
import {
  IoExpandOutline,
  IoImageOutline,
  IoLocate,
  IoLocationSharp,
  IoTrashOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { formatEventDateTime, pickEvidenceMedia, type EvidenceMediaFields, type PinnedMessageEntry } from '../../../shared/contracts/evidence';
import {
  resolveRideRouteFromEntry,
  type ResolvedRideRouteCardData,
} from '../../../shared/map/tripRouteResolver';
import { CauGiayRouteMapPreview } from '../../../shared/ui/CauGiayRouteMapPreview';
import { EvidenceSnippet } from '../../../shared/ui/EvidenceSnippet';
import { EvidenceMediaFrame } from './EvidenceMediaFrame';

export type ClueDirection = 'incoming' | 'outgoing';

export interface TimelineEntryItem {
  id: string;
  timestampText: string;
  direction: ClueDirection;
  content: string;
  fieldIconsEnabled?: boolean;
  media?: EvidenceMediaFields;
  rideRoute?: ResolvedRideRouteCardData;
}

/**
 * Heuristically parses direction from sender, sourceApp, or content.
 * Universal rules:
 * - Orders/purchases/deliveries: all incoming ('incoming').
 * - Banking: Inflow/money received is incoming ('incoming'); Outflow/spending is outgoing ('outgoing').
 * - Messages/chat:
 *     - If sender is explicitly 'me', 'user', 'husband' -> outgoing
 *     - If sender is 'them', 'shop', 'other' -> incoming
 *     - If text starts with indicators or subtitle shows who sent
 *     - Default incoming if from contact, outgoing if from husband
 */
export function resolveEntryDirection(
  entry: {
    sender?: string;
    text?: string;
    direction?: 'inflow' | 'outflow' | 'incoming' | 'outgoing';
  },
  sourceAppId?: string,
): ClueDirection {
  if (entry.direction === 'outgoing' || entry.direction === 'outflow') return 'outgoing';
  if (entry.direction === 'incoming' || entry.direction === 'inflow') return 'incoming';

  if (sourceAppId === 'ecommerce') {
    return 'incoming';
  }

  const sender = (entry.sender || '').toLowerCase().trim();
  if (
    sender === 'me' ||
    sender === 'user' ||
    sender === 'husband' ||
    sender.includes('chồng') ||
    sender.includes('nguyễn huy hoàng')
  ) {
    return 'outgoing';
  }

  if (
    sender === 'them' ||
    sender === 'shop' ||
    sender === 'other' ||
    sender.includes('vợ')
  ) {
    return 'incoming';
  }

  // Heuristic based on text content if sender is unknown
  // In Level 01, messages like "Anh ơi...", "Được rồi, cảm ơn anh.", "Em đặt rồi, 19h30..." are from "them" (incoming)
  // "Em kiểm tra lại...", "Màn phòng họp..." are from "me" (outgoing)
  const text = (entry.text || '').trim();
  if (/^(anh ơi|em đặt|được rồi|đúng là em|em đang|gặp em|mai mang trả)/i.test(text)) {
    return 'incoming';
  }
  if (/^(em kiểm tra|anh tới|anh xem|màn phòng họp|chờ anh|anh gửi)/i.test(text)) {
    return 'outgoing';
  }

  return 'incoming';
}

/**
 * Parses a PinnedMessageEntry into a normalized timeline item.
 */
export function parsePinnedMessageToTimelineEntry(
  msg: PinnedMessageEntry,
  sourceAppId?: string,
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>,
  fallbackRecordRefId?: string,
): TimelineEntryItem {
  const timestampText = formatEventDateTime(msg.eventDate, msg.eventTime, msg.rawTimestamp);
  const direction = resolveEntryDirection({
    sender: msg.sender,
    text: msg.text,
    direction: msg.direction,
  }, sourceAppId);
  const media = msg.imageSrc ? pickEvidenceMedia(msg) : undefined;
  const rideRoute = sourceAppId === 'ride-hailing'
    ? resolveRideRouteFromEntry(msg.recordId, msg.text, rideRouteLookup, fallbackRecordRefId) ?? undefined
    : undefined;

  return {
    id: msg.recordId,
    timestampText,
    direction,
    content: msg.text,
    fieldIconsEnabled: sourceAppId === 'ecommerce',
    ...(media ? { media } : {}),
    ...(rideRoute ? { rideRoute } : {}),
  };
}

/**
 * Parses a single record node (e.g. transaction, order, search, photo, call) into timeline entries.
 */
export function parseNodeToTimelineEntries(
  node: {
    messages?: PinnedMessageEntry[];
    subtitle?: string;
    label?: string;
    recordRefId?: string;
    eventDate?: string;
    eventTime?: string;
    rawTimestamp?: string | number;
    sourceAppId?: string;
    direction?: 'inflow' | 'outflow' | 'incoming' | 'outgoing';
  } & EvidenceMediaFields,
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>,
): TimelineEntryItem[] {
  if (node.messages && node.messages.length > 0) {
    const hasMessageMedia = node.messages.some(m => Boolean(m.imageSrc));
    const fallbackMatchIndex = !hasMessageMedia && node.imageSrc
      ? Math.max(0, node.messages.findIndex(m => m.recordId === node.recordRefId))
      : -1;
    return node.messages.map((m, index) => {
      const entry = parsePinnedMessageToTimelineEntry(
        m,
        node.sourceAppId,
        rideRouteLookup,
        node.recordRefId,
      );
      if (!hasMessageMedia && node.imageSrc && index === fallbackMatchIndex) {
        return {
          ...entry,
          media: pickEvidenceMedia(node),
        };
      }
      return entry;
    });
  }

  if (node.subtitle) {
    const timestampText = formatEventDateTime(node.eventDate, node.eventTime, node.rawTimestamp);
    let direction: ClueDirection = 'incoming';

    if (node.sourceAppId === 'ecommerce') {
      direction = 'incoming';
    } else if (node.sourceAppId === 'banking') {
      // Inflow / Outflow detection from amount or direction
      const sub = node.subtitle.toLowerCase();
      if (node.direction === 'outflow' || sub.includes('-') || sub.includes('thanh toán') || sub.includes('chuyển tiền')) {
        direction = 'outgoing';
      } else if (node.direction === 'inflow' || sub.includes('+') || sub.includes('nhận tiền') || sub.includes('hoàn')) {
        direction = 'incoming';
      } else {
        direction = 'outgoing';
      }
    } else if (node.direction) {
      direction = node.direction === 'outgoing' ? 'outgoing' : 'incoming';
    }

    const rideRoute = node.sourceAppId === 'ride-hailing'
      ? resolveRideRouteFromEntry(
        node.recordRefId || 'single_entry',
        node.subtitle,
        rideRouteLookup,
        node.recordRefId,
      ) ?? undefined
      : undefined;

    return [
      {
        id: 'single_entry',
        timestampText,
        direction,
        content: node.subtitle,
        fieldIconsEnabled: node.sourceAppId === 'ecommerce',
        ...(rideRoute ? { rideRoute } : {}),
      },
    ];
  }

  return [];
}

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
}) => {
  if (!entries || entries.length === 0) return null;

  return (
    <div className={`relative pl-4 ${relaxed ? 'space-y-3' : 'space-y-2.5'} ${className}`}>
      {/* Vertical Timeline Axis Line */}
      <div
        className="absolute left-[4.5px] top-2 bottom-2 w-[1px] bg-slate-300 pointer-events-none rounded-full"
        aria-hidden="true"
      />

      {entries.map((entry) => {
        const isIncoming = entry.direction === 'incoming';
        const arrow = isIncoming ? '↙' : '↗';
        const dotColorClass = isIncoming
          ? 'bg-[#DC2626] ring-[1.5px] ring-rose-200'
          : 'bg-slate-500 ring-[1.5px] ring-slate-200';
        const arrowColorClass = isIncoming
          ? 'text-[#DC2626]'
          : 'text-slate-500';
        const shouldTruncate = !entry.rideRoute && truncateLongEntries && isLongTimelineEntry(entry.content);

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
                <span className={`${relaxed ? 'text-xs' : 'text-note-meta'} text-slate-500`}>
                  {entry.timestampText}
                </span>
                <span
                  className={`${relaxed ? 'text-xs' : 'text-note-arrow'} select-none ${arrowColorClass}`}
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
                <div className="my-2 overflow-hidden rounded-[4px] border border-[#c2b7a3] bg-[#0B1017] p-1">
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
                    <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-[2px] bg-[#1C1C1E]">
                      <EvidenceMediaFrame
                        {...entry.media}
                        label={entry.content || 'Tệp đính kèm'}
                        clipIdPrefix={`inline-${entry.id}`}
                        fit="cover"
                        compactBadge
                      />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1 font-sans text-[10px] font-semibold text-slate-800">
                        {entry.media.isVideo ? (
                          <>
                            <IoVideocamOutline className="h-3 w-3 shrink-0 text-[#b91c1c]" aria-hidden="true" />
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
                      <div className="mt-0.5 flex items-center gap-0.5 font-sans text-[10px] font-medium text-[#b91c1c]">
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
                    className="mt-1 mb-1 flex w-full items-center gap-1.5 rounded-[3px] border border-[#c9bfa9] bg-[#e6dfd0]/85 p-1 text-left transition-colors hover:border-[#b91c1c]/60 hover:bg-[#dfd5c1] active:scale-[0.98] cursor-pointer"
                  >
                    {mediaThumbContent}
                  </button>
                ) : (
                  <div
                    data-inline-media={entry.id}
                    className="mt-1 mb-1 flex w-full items-center gap-1.5 rounded-[3px] border border-[#c9bfa9] bg-[#e6dfd0]/85 p-1 text-left"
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
                    className="overflow-hidden rounded-[4px] border border-[#c2b7a3] bg-[#ECEFE9]"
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
                    className="block w-full overflow-hidden rounded-[3px] border border-[#c9bfa9] bg-[#ECEFE9] text-left transition-colors hover:border-[#b91c1c]/60 active:scale-[0.99] cursor-pointer"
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
                    className="overflow-hidden rounded-[3px] border border-[#c9bfa9] bg-[#ECEFE9]"
                  >
                    <CauGiayRouteMapPreview
                      route={entry.rideRoute.route}
                      pickupLabel={entry.rideRoute.pickupLabel}
                      dropoffLabel={entry.rideRoute.dropoffLabel}
                      variant="compact"
                    />
                  </div>
                )}

                <div className={`space-y-0.5 ${relaxed ? 'text-[13px] leading-snug' : 'text-note-body'} text-slate-800`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <IoLocate
                      aria-hidden="true"
                      className={`${relaxed ? 'h-3.5 w-3.5' : 'h-3 w-3'} shrink-0 text-[#007A37]`}
                    />
                    <span className="sr-only">Điểm đón: </span>
                    <span className="min-w-0 flex-1 truncate" title={entry.rideRoute.pickupLabel}>
                      {entry.rideRoute.pickupLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <IoLocationSharp
                      aria-hidden="true"
                      className={`${relaxed ? 'h-3.5 w-3.5' : 'h-3 w-3'} shrink-0 text-[#DC2626]`}
                    />
                    <span className="sr-only">Điểm đến: </span>
                    <span className="min-w-0 flex-1 truncate" title={entry.rideRoute.dropoffLabel}>
                      {entry.rideRoute.dropoffLabel}
                    </span>
                  </div>
                </div>
              </div>
            ) : entry.content.trim() ? (
              <p
                className={`${relaxed ? 'text-[13px] leading-relaxed' : 'text-note-body'} text-slate-800 break-words whitespace-pre-line ${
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
                className="relative mt-0.5 inline-flex items-center gap-0.5 rounded-[2px] px-1 py-0.5 -ml-1 text-note-meta font-medium text-[#b91c1c] hover:bg-rose-100/80 hover:text-[#991b1b] active:scale-95 transition-colors cursor-pointer before:absolute before:-inset-1.5"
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
                className={`absolute right-0 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-rose-600 hover:bg-rose-100/80 transition-colors active:scale-90 cursor-pointer before:absolute before:-inset-1.5 ${
                  isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto'
                }`}
              >
                <IoTrashOutline className="text-[11px]" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

