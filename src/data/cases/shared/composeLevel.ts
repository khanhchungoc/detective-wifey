import type { LevelContact } from '../../../shared/contracts/case-schema';
import { recordMoment } from './storyDate';

/**
 * One husband's levels share one growing phone:
 * level N = level N-1 (`previous`) + the records level N adds + its explicit `changes`.
 * Records are joined by ID. Nothing here knows any husband, level or story.
 */
type Row = Record<string, unknown>;

export interface LevelChange {
  action: 'remove' | 'update';
  /** `contacts/<contactId>` or `<appId>/<collection>/<id>[/<collection>/<id>]`. */
  path: string;
  /** Fields to overwrite, for `update`. */
  set?: Row;
  /** The story reason. Mandatory. */
  reason: string;
}

export interface LevelParts {
  meta: Row;
  contacts: LevelContact[];
  apps: Record<string, unknown>;
  confrontationScript?: unknown;
  /** The level whose phone this level continues. Absent means a fresh phone. */
  previous?: LevelParts;
  changes?: LevelChange[];
}

// Order matters: a notification has both `id` and `orderId`, a call has both `callId` and `contactId`.
const ID_KEYS = ['messageId', 'callId', 'threadId', 'id', 'orderId', 'shopId', 'vaultId', 'contactId'] as const;
const UNREAD_COUNTERS = ['unreadCount', 'unreadBadge', 'chatUnreadCount'];
/** Lists inside one record that read in time order (1 oldest first, -1 newest first). */
const NESTED_ORDER: Record<string, 1 | -1> = { messages: 1, photos: -1, transactions: -1 };

const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function recordId(value: unknown): string | undefined {
  if (!isRow(value)) return undefined;
  const key = ID_KEYS.find((candidate) => typeof value[candidate] === 'string');
  return key ? (value[key] as string) : undefined;
}

const isRecordList = (value: unknown): value is Row[] => Array.isArray(value) && value.every((item) => recordId(item) !== undefined);

/** Carried content was seen in the earlier level, so it is never unread. */
function markRead(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(markRead);
  if (!isRow(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (UNREAD_COUNTERS.includes(key)) return [key, 0];
    if (key === 'isRead') return [key, true];
    return [key, markRead(item)];
  }));
}

function sortByTime(records: Row[], direction: 1 | -1, narrativeDate: string): Row[] {
  const times = records.map((record) => recordMoment(record, narrativeDate)?.at);
  if (times.some((time) => time === undefined)) return records;
  return records
    .map((record, index) => ({ record, time: times[index] as number }))
    .sort((a, b) => (a.time - b.time) * direction)
    .map(({ record }) => record);
}

/** Own records first in authored order, then the remaining carried ones. Nested time lists stay chronological. */
function mergeRecords(own: Row[], carried: Row[], order: 1 | -1 | undefined, narrativeDate: string): Row[] {
  const earlier = new Map(carried.map((record) => [recordId(record), record]));
  const merged = own.map((record) => {
    const match = earlier.get(recordId(record));
    return match ? (mergeValue(record, match, '', true, narrativeDate) as Row) : record;
  });
  const ownIds = new Set(own.map(recordId));
  const rest = carried.filter((record) => !ownIds.has(recordId(record)));
  if (!order) return [...merged, ...rest];
  return sortByTime(order === 1 ? [...rest, ...merged] : [...merged, ...rest], order, narrativeDate);
}

function mergeValue(own: unknown, carried: unknown, key: string, inRecord: boolean, narrativeDate: string): unknown {
  if (own === undefined) return carried;
  if (carried === undefined) return own;
  if (isRecordList(own) && isRecordList(carried)) return mergeRecords(own, carried, inRecord ? NESTED_ORDER[key] : undefined, narrativeDate);
  if (isRow(own) && isRow(carried)) {
    const keys = new Set([...Object.keys(own), ...Object.keys(carried)]);
    return Object.fromEntries([...keys].map((name) => [name, mergeValue(own[name], carried[name], name, inRecord, narrativeDate)]));
  }
  return own;
}

const DATE_FIELDS = ['timestamp', 'orderDate', 'date', 'lastMessageTimestamp', 'time', 'fullDate'];
const YEARLESS_DATE = /^\d{1,2}\/\d{1,2}(?=\s|$)/;

/** A carried "dd/mm" date keeps the year of the level that showed it, once the story moves to another year. */
function stampYear(value: unknown, narrativeDate: string): unknown {
  if (Array.isArray(value)) return value.map((item) => stampYear(item, narrativeDate));
  if (!isRow(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (!DATE_FIELDS.includes(key) || typeof item !== 'string') return [key, stampYear(item, narrativeDate)];
    return [key, item.replace(YEARLESS_DATE, (date) => `${date}/${new Date(recordMoment({ date }, narrativeDate)!.at).getUTCFullYear()}`)];
  }));
}

/**
 * Suspect IDs are per-level slots. A carried record follows its person into the new pool,
 * or loses the tag when that person is no suspect here. Other values (the husband) stay.
 */
function retagSuspects(value: unknown, slots: Map<unknown, unknown>): unknown {
  if (Array.isArray(value)) return value.map((item) => retagSuspects(item, slots));
  if (!isRow(value)) return value;
  const row = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, retagSuspects(item, slots)]));
  if (!slots.has(row.suspectId)) return row;
  const next = slots.get(row.suspectId);
  if (next) return { ...row, suspectId: next };
  delete row.suspectId;
  delete row.suspectName;
  return row;
}

function suspectSlots(before: Row, after: Row): Map<unknown, unknown> {
  const pool = (meta: Row) => (Array.isArray(meta.suspectPool) ? (meta.suspectPool as Row[]) : []);
  const now = new Map(pool(after).map((suspect) => [suspect.personId, suspect.suspectId]));
  return new Map(pool(before).map((suspect) => [suspect.suspectId, now.get(suspect.personId)]));
}

/** Applies one `remove` or `update` to the carried phone. A missing target fails loudly. */
function applyChange(phone: Row, change: LevelChange, level: string): void {
  const where = `${level}: ${change.action} "${change.path}"`;
  if (!change.reason?.trim()) throw new Error(`${where} needs a reason`);
  const [root, ...rest] = change.path.split('/');
  const segments = root === 'contacts' ? [root, ...rest] : ['apps', root, ...rest];
  const id = segments.pop();
  let node: unknown = phone;
  for (const segment of segments) {
    node = Array.isArray(node) ? node.find((item) => recordId(item) === segment) : isRow(node) ? node[segment] : undefined;
  }
  const list = Array.isArray(node) ? (node as Row[]) : [];
  const index = list.findIndex((item) => recordId(item) === id);
  if (index < 0) throw new Error(`${where}: no such carried record`);
  if (change.action === 'remove') list.splice(index, 1);
  else list[index] = { ...list[index], ...change.set };
}

/** The full phone of a level. Without `previous` and `changes` the parts come back untouched. */
export function composeLevel(parts: LevelParts): LevelParts {
  if (!parts.previous && !parts.changes?.length) return parts;
  const earlier = parts.previous ? composeLevel(parts.previous) : undefined;
  const narrativeDate = String(parts.meta.narrativeDate);
  let carried = markRead(structuredClone({ contacts: earlier?.contacts ?? [], apps: earlier?.apps ?? {} })) as Row;
  const earlierDate = String(earlier?.meta.narrativeDate ?? narrativeDate);
  if (earlierDate.slice(0, 4) !== narrativeDate.slice(0, 4)) carried = stampYear(carried, earlierDate) as Row;
  if (earlier) carried = retagSuspects(carried, suspectSlots(earlier.meta, parts.meta)) as Row;
  for (const change of parts.changes ?? []) applyChange(carried, change, String(parts.meta.caseId));
  return {
    meta: parts.meta,
    confrontationScript: parts.confrontationScript,
    contacts: mergeRecords(parts.contacts as unknown as Row[], carried.contacts as Row[], undefined, narrativeDate) as unknown as LevelContact[],
    apps: mergeValue(parts.apps, carried.apps, 'apps', false, narrativeDate) as Record<string, unknown>,
  };
}
