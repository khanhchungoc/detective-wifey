import {
  formatEventDateTime,
  pickEvidenceMedia,
  type EvidenceMediaFields,
  type PinnedMessageEntry,
} from '../../../../shared/contracts/evidence';
import { resolveRideRouteFromEntry, type ResolvedRideRouteCardData } from '../../../../shared/map/tripRouteResolver';

export type ClueDirection = 'incoming' | 'outgoing';

export interface TimelineEntryItem {
  id: string;
  timestampText: string;
  direction: ClueDirection;
  content: string;
  fieldIconsEnabled?: boolean;
  media?: EvidenceMediaFields;
  rideRoute?: ResolvedRideRouteCardData;
  sender?: string;
  /** Group chats only. */
  senderName?: string;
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
    ...(msg.sender ? { sender: msg.sender } : {}),
    ...(msg.senderName ? { senderName: msg.senderName } : {}),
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
