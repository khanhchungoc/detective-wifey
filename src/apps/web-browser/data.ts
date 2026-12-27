import { record, records, text } from '../../shared/data/read';
import type { UniversalEvidenceItem } from '../../features/investigation';

export interface WebPageSection {
  heading?: string;
  body?: string;
  items?: string[];
}

export interface WebPageTable {
  headers: string[];
  rows: string[][];
}

export type WebPageIllustration =
  | 'dress'
  | 'weather'
  | 'pomelo'
  | 'grid'
  | 'motorbike'
  | 'keyboard'
  | 'heater';

export interface WebPageHighlight {
  label: string;
  value: string;
}

export interface WebPageReview {
  author: string;
  text: string;
}

export interface WebPage {
  id: string;
  title: string;
  url: string;
  content: string;
  time?: string;
  timestamp?: string;
  clueRefId?: string;
  siteName?: string;
  category?: string;
  illustration?: WebPageIllustration;
  subtitle?: string;
  highlights?: WebPageHighlight[];
  sections?: WebPageSection[];
  table?: WebPageTable;
  reviews?: WebPageReview[];
  note?: string;
}

export interface WebBrowserData {
  history: WebPage[];
  tabs: WebPage[];
}

export type BrowserRoute =
  | { view: 'start' }
  | { view: 'history' }
  | { view: 'tabs' }
  | { view: 'results'; query: string; matches: WebPage[] }
  | { view: 'page'; page: WebPage };

export interface BrowserNavState {
  entries: BrowserRoute[];
  index: number;
}

const WEB_PAGE_ILLUSTRATIONS: ReadonlySet<WebPageIllustration> = new Set([
  'dress',
  'weather',
  'pomelo',
  'grid',
  'motorbike',
  'keyboard',
  'heater',
]);

function readStringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map(text).filter(item => item.length > 0)
    : [];
}

function readWebPageIllustration(value: unknown): WebPageIllustration | undefined {
  const raw = text(value) as WebPageIllustration;
  return WEB_PAGE_ILLUSTRATIONS.has(raw) ? raw : undefined;
}

function readWebPageHighlights(value: unknown): WebPageHighlight[] {
  return records(value)
    .map(item => ({
      label: text(item.label),
      value: text(item.value),
    }))
    .filter(item => item.label.length > 0 && item.value.length > 0);
}

function readWebPageReviews(value: unknown): WebPageReview[] {
  return records(value)
    .map(item => ({
      author: text(item.author),
      text: text(item.text),
    }))
    .filter(item => item.author.length > 0 && item.text.length > 0);
}

function readWebPageSection(value: unknown): WebPageSection | null {
  const row = record(value);
  const heading = text(row.heading);
  const body = text(row.body);
  const items = readStringList(row.items);
  if (!heading && !body && items.length === 0) return null;

  return {
    ...(heading ? { heading } : {}),
    ...(body ? { body } : {}),
    ...(items.length > 0 ? { items } : {}),
  };
}

function readWebPageTable(value: unknown): WebPageTable | undefined {
  const raw = record(value);
  const headers = readStringList(raw.headers);
  const rows = Array.isArray(raw.rows)
    ? raw.rows
        .filter(Array.isArray)
        .map(row => row.map(text))
        .filter(row => row.some(cell => cell.length > 0))
    : [];
  if (headers.length === 0 && rows.length === 0) return undefined;
  return { headers, rows };
}

function readWebPage(value: unknown): WebPage {
  const row = record(value);
  const time = text(row.time);
  const timestamp = text(row.timestamp);
  const clueRefId = text(row.clueRefId);
  const siteName = text(row.siteName);
  const category = text(row.category);
  const illustration = readWebPageIllustration(row.illustration);
  const subtitle = text(row.subtitle);
  const highlights = readWebPageHighlights(row.highlights);
  const sections = records(row.sections)
    .map(readWebPageSection)
    .filter((section): section is WebPageSection => section !== null);
  const table = readWebPageTable(row.table);
  const reviews = readWebPageReviews(row.reviews);
  const note = text(row.note);

  return {
    id: text(row.id),
    title: text(row.title),
    url: text(row.url),
    content: text(row.content),
    ...(time ? { time } : {}),
    ...(timestamp ? { timestamp } : {}),
    ...(clueRefId ? { clueRefId } : {}),
    ...(siteName ? { siteName } : {}),
    ...(category ? { category } : {}),
    ...(illustration ? { illustration } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(highlights.length > 0 ? { highlights } : {}),
    ...(sections.length > 0 ? { sections } : {}),
    ...(table ? { table } : {}),
    ...(reviews.length > 0 ? { reviews } : {}),
    ...(note ? { note } : {}),
  };
}

export function readAppData(value: unknown): WebBrowserData {
  const data = record(value);
  return {
    history: records(data.history).map(readWebPage),
    tabs: records(data.tabs).map(readWebPage),
  };
}

/**
 * Normalizes Vietnamese text for accent-insensitive and case-insensitive local search.
 */
export function normalizeSearchText(value: string): string {
  return value
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeUrlKey(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

export function dedupePagesByUrl(pages: readonly WebPage[]): WebPage[] {
  const seen = new Map<string, WebPage>();
  for (const page of pages) {
    const key = normalizeUrlKey(page.url) || page.id;
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, page);
      continue;
    }
    if (!existing.clueRefId && page.clueRefId) {
      seen.set(key, page);
    }
  }
  return Array.from(seen.values());
}

/**
 * Searches local level pages by exact URL first, then accent-insensitive title, URL, and content.
 */
export function searchPages(pages: readonly WebPage[], query: string): WebPage[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const uniquePages = dedupePagesByUrl(pages);
  const normalizedUrlQuery = normalizeUrlKey(trimmed);
  if (normalizedUrlQuery) {
    const exactMatch = uniquePages.find(page => normalizeUrlKey(page.url) === normalizedUrlQuery);
    if (exactMatch) return [exactMatch];
  }

  const needle = normalizeSearchText(trimmed);
  if (!needle) return [];

  return uniquePages.filter(page => {
    const haystack = normalizeSearchText(`${page.title} ${page.url} ${page.content}`);
    return haystack.includes(needle);
  });
}

/**
 * Returns typeahead suggestions from browsing history while typing in the URL/search box.
 * Prioritizes title and URL matches over content-only matches.
 */
export function suggestHistoryPages(
  history: readonly WebPage[],
  query: string,
  limit = 5,
): WebPage[] {
  const trimmed = query.trim();
  if (!trimmed || /^safali:\/\//i.test(trimmed)) return [];

  const needle = normalizeSearchText(trimmed);
  if (!needle) return [];

  const uniqueHistory = dedupePagesByUrl(history);
  const primary: WebPage[] = [];
  const secondary: WebPage[] = [];

  for (const page of uniqueHistory) {
    const titleAndUrl = normalizeSearchText(`${page.title} ${page.url}`);
    if (titleAndUrl.includes(needle)) {
      primary.push(page);
      continue;
    }
    if (normalizeSearchText(page.content).includes(needle)) {
      secondary.push(page);
    }
  }

  return [...primary, ...secondary].slice(0, limit);
}

export function splitParagraphs(content: string): string[] {
  return content
    .split(/\r?\n\s*\r?\n/)
    .map(part => part.trim())
    .filter(Boolean);
}

export function buildBrowserEvidenceItem(
  page: WebPage,
  caseId: string,
  husbandShortName: string,
): UniversalEvidenceItem {
  const timestamp = page.timestamp || page.time;
  const subtitle = page.time ? `${page.time} • ${page.url}` : page.url;
  const snippet = page.content ? `${page.title}\n${page.url}\n${page.content}` : `${page.title}\n${page.url}`;

  return {
    title: page.title,
    profileName: husbandShortName,
    subtitle,
    snippet,
    suspectToTag: page.title || 'Lịch sử duyệt web',
    kind: 'search',
    rawTimestamp: timestamp,
    source: {
      caseId,
      recordId: page.id,
      title: page.title,
      snippet: page.content || page.url,
      subtitle: page.url,
      kind: 'search',
      rawTimestamp: timestamp,
      ...(page.clueRefId ? { clueRefId: page.clueRefId } : {}),
    },
  };
}

export function getRouteDisplayUrl(route: BrowserRoute): string {
  switch (route.view) {
    case 'page':
      return route.page.url;
    case 'tabs':
      return 'safali://tabs';
    case 'history':
      return 'safali://history';
    case 'results':
      return route.query;
    case 'start':
    default:
      return '';
  }
}

export function pushBrowserRoute(state: BrowserNavState, route: BrowserRoute): BrowserNavState {
  const current = state.entries[state.index];
  if (
    current &&
    current.view === route.view &&
    (route.view === 'start' ||
      route.view === 'history' ||
      route.view === 'tabs' ||
      (route.view === 'page' && current.view === 'page' && current.page.id === route.page.id && current.page.url === route.page.url) ||
      (route.view === 'results' && current.view === 'results' && current.query === route.query))
  ) {
    return state;
  }

  const nextEntries = [...state.entries.slice(0, state.index + 1), route];
  return {
    entries: nextEntries,
    index: nextEntries.length - 1,
  };
}

export function goBackRoute(state: BrowserNavState): BrowserNavState {
  if (state.index <= 0) return state;
  return { ...state, index: state.index - 1 };
}

export function goForwardRoute(state: BrowserNavState): BrowserNavState {
  if (state.index >= state.entries.length - 1) return state;
  return { ...state, index: state.index + 1 };
}
