import type { CaseGraphNode } from '../../../shared/contracts/knowledge-graph';
import { composeLevel, recordId, type LevelParts } from './composeLevel';
import { recordMoment } from './storyDate';

/**
 * Author rules for one husband's levels. Returns one message per broken rule, naming level and record.
 * A test runs it over every registered husband.
 */
type Row = Record<string, unknown>;

interface Entry {
  path: string;
  app: string;
  id: string;
  record: Row;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);
const money = (value: unknown) => Number(String(value).replace(/[^\d+-]/g, ''));

/** Every record with an ID, at any depth, with the same path form that `changes` use. */
function walk(value: unknown, path: string, app: string, out: Entry[], duplicates: string[]): Entry[] {
  if (Array.isArray(value)) {
    const seen = new Set<string>();
    for (const item of value) {
      const id = recordId(item);
      if (id === undefined) continue;
      if (seen.has(id)) duplicates.push(`${path}/${id}`);
      seen.add(id);
      out.push({ path: `${path}/${id}`, app, id, record: item as Row });
      walk(item, `${path}/${id}`, app, out, duplicates);
    }
  } else if (isRow(value)) {
    for (const [key, item] of Object.entries(value)) walk(item, `${path}/${key}`, app, out, duplicates);
  }
  return out;
}

function records(parts: LevelParts, duplicates: string[] = []): Entry[] {
  const out = walk(parts.contacts, 'contacts', 'contacts', [], duplicates);
  for (const [app, data] of Object.entries(parts.apps)) walk(data, app, app, out, duplicates);
  return out;
}

function openApps({ meta }: LevelParts): string[] {
  const grayed = new Set(Array.isArray(meta.grayedOutAppIds) ? meta.grayedOutAppIds : []);
  return (Array.isArray(meta.activeAppIds) ? (meta.activeAppIds as string[]) : []).filter((id) => !grayed.has(id));
}

const narrativeAt = ({ meta }: LevelParts) =>
  Date.parse(`${String(meta.narrativeDate)}T${(meta.deviceMetadata as { narrativeTime: string }).narrativeTime}:00Z`);

function checkContinuation(parts: LevelParts, previous: LevelParts, own: Entry[], report: (message: string) => void): void {
  const before = composeLevel(previous);
  const beforeEntries = records(before);
  const beforePaths = new Set(beforeEntries.map((entry) => entry.path));
  const after = composeLevel(parts);
  const afterPaths = new Set(records(after).map((entry) => entry.path));

  const removed = (parts.changes ?? []).filter((change) => change.action === 'remove').map((change) => change.path);
  for (const path of beforePaths) {
    if (!afterPaths.has(path) && !removed.some((target) => path === target || path.startsWith(`${target}/`))) {
      report(`carried record ${path} is gone without a "remove" reason`);
    }
  }

  const then = narrativeAt(previous);
  const narrativeDate = String(parts.meta.narrativeDate);
  const wasOpen = new Set(openApps(before));
  for (const { path, app, record } of own) {
    if (app === 'photos' && /\/photos\/[^/]+$/.test(path) && beforePaths.has(path)) report(`${path} overwrites a carried photo; give it a new ID`);
    if (beforePaths.has(path) || !wasOpen.has(app) || record.backdatedReason) continue;
    const moment = recordMoment(record, narrativeDate);
    // A date without a clock counts as the end of that day.
    if (moment && moment.at + (moment.hasTime ? 0 : DAY_MS - 1) <= then) {
      report(`${path} is new but dated before the previous level; give it a "backdatedReason"`);
    }
  }

  const nowOpen = new Set(openApps(after));
  for (const app of wasOpen) if (!nowOpen.has(app)) report(`app "${app}" was open before and is grayed now`);

  const graph = parts.meta.knowledgeGraph as { nodes?: CaseGraphNode[] } | undefined;
  for (const node of graph?.nodes ?? []) {
    if (node.reusesEarlierRecord) continue;
    // `chat:<shopId>:message:<id>` style references name a record in each segment.
    const refs = [node.recordRefId, ...(node.alternateRecordRefIds ?? [])].flatMap((ref) => ref?.split(':') ?? []);
    const carried = beforeEntries.find((entry) => (!node.sourceAppId || entry.app === node.sourceAppId) && refs.includes(entry.id));
    if (carried) report(`graph node ${node.nodeId} uses carried record ${carried.path} without "reusesEarlierRecord"`);
  }

  const bankBefore = before.apps.banking as Row | undefined;
  const bankAfter = after.apps.banking as Row | undefined;
  if (bankBefore?.balance !== undefined && bankAfter) {
    const earlierIds = new Set(rows(bankBefore.transactions).map(recordId));
    const expected = rows(bankAfter.transactions)
      .filter((tx) => !earlierIds.has(recordId(tx)))
      .reduce((sum, tx) => sum + money(tx.amount), money(bankBefore.balance));
    if (money(bankAfter.balance) !== expected) {
      report(`banking balance is ${money(bankAfter.balance)}, but previous balance plus new transactions is ${expected}`);
    }
  }
}

function checkOne(parts: LevelParts, report: (message: string) => void): void {
  const duplicates: string[] = [];
  const own = records(parts, duplicates);
  for (const path of duplicates) report(`duplicate ID ${path}`);

  const narrativeDate = String(parts.meta.narrativeDate);
  const now = narrativeAt(parts);
  for (const { path, record } of own) {
    const moment = recordMoment(record, narrativeDate);
    if (moment && moment.at > now) report(`${path} is dated after the narrative time`);
  }
  if (parts.previous) checkContinuation(parts, parts.previous, own, report);
}

/** One contact ID is one person in every level of a husband. */
function checkIdentities(levels: LevelParts[], errors: string[]): void {
  const owners = new Map<string, { owner: string; level: string }>();
  for (const parts of levels) {
    const level = String(parts.meta.caseId);
    for (const contact of parts.contacts) {
      const owner = String(contact.personId ?? contact.orgId);
      const first = owners.get(contact.contactId);
      if (!first) owners.set(contact.contactId, { owner, level });
      else if (first.owner !== owner) errors.push(`${level}: ${contact.contactId} is ${owner}, but ${first.owner} in ${first.level}`);
    }
  }
}

export function checkLevelChain(levels: LevelParts[]): string[] {
  const errors: string[] = [];
  for (const parts of levels) {
    const report = (message: string) => errors.push(`${String(parts.meta.caseId)}: ${message}`);
    try {
      checkOne(parts, report);
    } catch (error) {
      report((error as Error).message);
    }
  }
  checkIdentities(levels, errors);
  return errors;
}
