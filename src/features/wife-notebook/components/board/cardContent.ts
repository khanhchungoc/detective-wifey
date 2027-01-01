import { formatEventDateTime, pickEvidenceMedia, type EvidenceMediaFields } from '../../../../shared/contracts/evidence';
import type { CaseGraphNode } from '../../../../shared/contracts/knowledge-graph';
import type { ResolvedRideRouteCardData } from '../../../../shared/map/tripRouteResolver';
import { extractPhotoMeta } from '../EvidenceMediaFrame';
import { parseNodeToTimelineEntries, type ClueDirection, type TimelineEntryItem } from './timelineEntries';

/** One content budget for every card: a time line counts one, the media row counts two. */
const MAX_LINES = 7;
const MEDIA_ROWS = 2;
/** Text widths in px: across the card, and beside the 48px thumbnail. */
const LINE_PX = 154;
const CAPTION_PX = 98;
/** The card's 13px text (`text-ios-footnote`) and its letter spacing. */
export const CARD_FONT = '13px "Pangolin"';
export const CARD_FONT_SAMPLE = 'Tiếng Việt ăâđêôơư';
const LETTER_SPACING_PX = -0.065;
/** Width of one character when no canvas or font is there to measure (tests, before the font loads). */
const FALLBACK_CHAR_PX = 7;
/** Phone numbers and account numbers: the details that match cards with each other. */
const MATCH_KEY = /\d(?:[ .]?\d){8,}/;

export interface CardLine {
  text: string;
  /** Read by screen readers only, e.g. "Điểm đón". */
  label?: string;
  rows: number;
}

export interface CardBlock {
  id: string;
  /** Empty when the block above already shows this time. */
  time: string;
  direction?: ClueDirection;
  /** Set when the card holds messages from more than one sender. */
  sender?: string;
  caption?: CardLine;
  media?: EvidenceMediaFields;
  lines: CardLine[];
}

export interface CardContent {
  /** A picture with no text of its own: the large picture is the card. */
  isPhoto: boolean;
  /** The one sender of a group chat card, shown under the title. */
  sender?: string;
  blocks: CardBlock[];
  /** Badge on the thumbnail: pictures not drawn on the card. */
  extraMedia: number;
  /** Entries, fields and cut texts the card does not show in full. */
  hidden: number;
  hiddenEntryId?: string;
}

let context: CanvasRenderingContext2D | null = null;

export function isCardFontReady(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fonts?.check(CARD_FONT, CARD_FONT_SAMPLE));
}

/** Rendered width of a text in px, measured with the card font when possible. */
function textWidth(text: string): number {
  if (isCardFontReady()) {
    context ??= document.createElement('canvas').getContext('2d');
    if (context) {
      context.font = CARD_FONT;
      return context.measureText(text).width + text.length * LETTER_SPACING_PX;
    }
  }
  return (text.length + (text.match(/[A-ZÀ-Ỹ0-9]/g)?.length ?? 0) * 0.15) * FALLBACK_CHAR_PX;
}

/** Lines that a text needs when it wraps at word ends and after hyphens. */
function countRows(text: string, width: number): number {
  let rows = 1;
  let used = 0;
  const space = textWidth(' ');
  for (const word of text.split(/\s+/)) {
    word.split(/(?<=-)(?=\p{L})/u).forEach((part, i) => {
      const size = textWidth(part);
      const next = used ? used + (i ? 0 : space) + size : size;
      if (next <= width) used = next;
      else {
        if (used) rows++;
        rows += Math.max(0, Math.ceil(size / width) - 1);
        used = size % width || width;
      }
    });
  }
  return rows;
}

/** A cut text starts near its matching key, so the key is never what gets cut off. */
function keepKeyVisible(text: string, rows: number, width: number): string {
  const key = MATCH_KEY.exec(text);
  if (!key) return text;
  const end = key.index + key[0].length;
  if (countRows(text.slice(0, end), width) <= rows) return text;
  // The earliest word from which the key still fits, so the card fills all its lines.
  let start = 0;
  while (start < key.index && countRows(`…${text.slice(start, end)}`, width) > rows) {
    const space = text.indexOf(' ', start);
    start = space < 0 ? key.index : space + 1;
  }
  return `…${text.slice(start)}`;
}

interface Source { text: string; label?: string }

function linesOf(entry: TimelineEntryItem): Source[] {
  if (entry.rideRoute) {
    return [
      { label: 'Điểm đón', text: entry.rideRoute.pickupLabel },
      { label: 'Điểm đến', text: entry.rideRoute.dropoffLabel },
    ];
  }
  return entry.content.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const field = entry.fieldIconsEnabled ? /^([^:]{2,16}): (.+)$/.exec(line) : null;
    return field ? { label: field[1], text: field[2] } : { text: line };
  });
}

function photoContent(node: CaseGraphNode): CardContent {
  // A pinned photo keeps its description as a message once it has been through a tag.
  const first = node.messages?.[0];
  const subtitle = (node.subtitle || first?.text || '').trim();
  const meta = extractPhotoMeta({
    imageSrc: node.imageSrc,
    subtitle,
    eventDate: node.eventDate ?? first?.eventDate,
    eventTime: node.eventTime ?? first?.eventTime,
    rawTimestamp: node.rawTimestamp ?? first?.rawTimestamp,
  });
  const time = meta ? formatEventDateTime(undefined, meta.dateTimeText) : '';
  // A description that is neither the time nor the place still belongs on the card.
  const note = meta?.locationText || (/^[\d\s/:·]+$/.test(subtitle) ? '' : subtitle);
  const rows = note ? countRows(note, LINE_PX) : 0;
  return {
    isPhoto: true,
    blocks: [{ id: 'photo', time, lines: note ? [{ text: note, rows: Math.min(2, rows) }] : [] }],
    extraMedia: 0,
    hidden: (rows > 2 ? 1 : 0) + Math.max(0, (node.messages?.length ?? 0) - 1),
  };
}

/** What one card shows: the newest entries that fit, matching keys first, drawn oldest to newest. */
export function planCardContent(
  node: CaseGraphNode,
  rideRouteLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>,
): CardContent {
  const hasMessages = Boolean(node.messages?.length);
  const isOrder = node.sourceAppId === 'ecommerce';
  const hasText = hasMessages || Boolean(node.subtitle);
  if (node.imageSrc && !(isOrder && hasText) && !(node.conversationId && hasMessages)) return photoContent(node);

  const entries = parseNodeToTimelineEntries(node, rideRouteLookup);
  // An order keeps its product picture in the thumbnail slot.
  if (node.imageSrc && !entries.some(entry => entry.media) && entries[0]) entries[0] = { ...entries[0], media: pickEvidenceMedia(node) };

  const withMedia = entries.filter(entry => entry.media?.imageSrc);
  const picture = withMedia[withMedia.length - 1];
  const hasKey = (entry: TimelineEntryItem) => MATCH_KEY.test(entry.content);
  const newest = [...entries].reverse();
  const priority = [...new Set([...newest.filter(hasKey), ...(picture ? [picture] : []), ...newest])];

  const blocks = new Map<string, CardBlock>();
  const senders = [...new Set(entries.flatMap(entry => entry.senderName ?? []))];
  const sender = senders.length === 1 ? senders[0] : undefined;
  let left = MAX_LINES - (sender ? 1 : 0);
  let hidden = 0;
  for (const entry of priority) {
    const sources = linesOf(entry);
    const media = entry === picture ? entry.media : undefined;
    const first = media ? sources.shift() : undefined;
    const timeRows = entry.timestampText ? 1 : 0;
    const senderRows = senders.length > 1 && entry.senderName ? 1 : 0;
    const needed = timeRows + senderRows + (media ? MEDIA_ROWS : sources.length ? 1 : 0);
    if (needed > left) {
      hidden++;
      continue;
    }
    left -= timeRows + senderRows + (media ? MEDIA_ROWS : 0);

    const fit = (source: Source, max: number, width: number): CardLine => {
      const need = countRows(source.text, width);
      const rows = Math.min(need, max);
      if (need > rows) hidden++;
      return { label: source.label, rows, text: need > rows ? keepKeyVisible(source.text, rows, width) : source.text };
    };
    const caption = first && fit(first, MEDIA_ROWS, CAPTION_PX);
    const perLine = sources.length > 1 ? (entry.rideRoute ? 2 : 1) : entries.length > 1 ? 2 : MAX_LINES;
    const shown = new Map<Source, CardLine>();
    for (const source of [...sources].sort((a, b) => Number(MATCH_KEY.test(b.text)) - Number(MATCH_KEY.test(a.text)))) {
      if (left < 1) {
        hidden++;
        continue;
      }
      // The first field of an order is the product: two lines, so its size is not cut off.
      const max = entry.fieldIconsEnabled && !media && source === sources[0] ? 2 : perLine;
      const line = fit(source, Math.min(max, left), LINE_PX);
      left -= line.rows;
      shown.set(source, line);
    }

    // An arrow only where sent or received is known, not guessed for a note or a contact.
    const showArrow = Boolean(node.conversationId) || (!isOrder && (Boolean(node.direction) || node.sourceAppId === 'banking'
      || Boolean(node.messages?.some(message => message.recordId === entry.id && message.direction))));
    blocks.set(entry.id, {
      id: entry.id,
      time: entry.timestampText,
      direction: showArrow ? entry.direction : undefined,
      sender: senderRows ? entry.senderName : undefined,
      media,
      caption,
      lines: sources.flatMap(source => shown.get(source) ?? []),
    });
  }

  const ordered = entries.flatMap(entry => blocks.get(entry.id) ?? []);
  return {
    isPhoto: false,
    sender,
    blocks: ordered.map((block, i) => {
      const above = ordered[i - 1];
      return above && above.time === block.time && above.direction === block.direction ? { ...block, time: '' } : block;
    }),
    extraMedia: Math.max(0, withMedia.length - 1),
    hidden,
    hiddenEntryId: entries.find(entry => !blocks.has(entry.id))?.id,
  };
}
