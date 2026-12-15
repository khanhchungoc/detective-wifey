import { record, records, textFields } from '../../shared/data/read';

export interface PersonalNote {
  id: string;
  title: string;
  content: string;
  suspectName: string;
  clueRefId: string;
  date: string;
  lastModified: string;
  isPinned: boolean;
}

export interface NoteMeta {
  displayDate: string;
  eventDate?: string;
  eventTime?: string;
  readerBody: string;
  previewSnippet: string;
  groupKey: string;
  groupLabel: string;
}

export interface NoteGroup {
  key: string;
  label: string;
  items: Array<{ note: PersonalNote; meta: NoteMeta }>;
}

const DATE_LINE_RE = /^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)(?:[\s·]+(\d{1,2}:\d{2}))?$/;
const DATE_MONTH_RE = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/;

export function readAppData(value: unknown): { notes: PersonalNote[] } {
  const data = record(value);
  return {
    notes: records(data.notes).map((row) => ({
      ...textFields(row, ['id', 'title', 'content', 'suspectName', 'clueRefId', 'date', 'lastModified'] as const),
      isPinned: row.isPinned === true,
    })),
  };
}

export function extractNoteMeta(note: PersonalNote): NoteMeta {
  const explicitDate = note.date.trim() || note.lastModified.trim();
  const lines = note.content.split(/\r?\n/);
  const firstLine = (lines[0] || '').trim();
  const leadingMatch = !explicitDate ? DATE_LINE_RE.exec(firstLine) : null;

  let displayDate = '';
  let eventDate: string | undefined;
  let eventTime: string | undefined;
  let readerBody = note.content;

  if (explicitDate) {
    displayDate = explicitDate;
    const parsedExplicit = DATE_LINE_RE.exec(explicitDate);
    if (parsedExplicit) {
      eventDate = parsedExplicit[1];
      eventTime = parsedExplicit[2] || undefined;
    } else {
      const dm = DATE_MONTH_RE.exec(explicitDate);
      if (dm) eventDate = dm[0];
    }
  } else if (leadingMatch) {
    displayDate = leadingMatch[0];
    eventDate = leadingMatch[1];
    eventTime = leadingMatch[2] || undefined;
    const stripped = lines.slice(1).join('\n').replace(/^\s+/, '');
    readerBody = stripped || note.content;
  }

  const firstBodyLine =
    readerBody
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) || '';
  const previewSnippet = firstBodyLine.replace(/^[-•]\s+/, '').replace(/\s+/g, ' ').trim();

  let groupKey = 'recent';
  let groupLabel = 'Gần đây';
  if (note.isPinned) {
    groupKey = 'pinned';
    groupLabel = 'Đã ghim';
  } else if (displayDate) {
    const monthMatch = DATE_MONTH_RE.exec(displayDate);
    if (monthMatch) {
      const month = Number.parseInt(monthMatch[2], 10);
      if (month >= 1 && month <= 12) {
        groupKey = `month-${month}`;
        groupLabel = `Tháng ${month}`;
      }
    }
  }

  return {
    displayDate,
    eventDate,
    eventTime,
    readerBody,
    previewSnippet,
    groupKey,
    groupLabel,
  };
}

export function groupNotes(notes: PersonalNote[]): NoteGroup[] {
  const groups = new Map<string, NoteGroup>();
  for (const note of notes) {
    const meta = extractNoteMeta(note);
    let group = groups.get(meta.groupKey);
    if (!group) {
      group = { key: meta.groupKey, label: meta.groupLabel, items: [] };
      groups.set(meta.groupKey, group);
    }
    group.items.push({ note, meta });
  }

  const ordered: NoteGroup[] = [];
  const pinnedGroup = groups.get('pinned');
  if (pinnedGroup) {
    ordered.push(pinnedGroup);
  }
  for (const [key, group] of groups.entries()) {
    if (key !== 'pinned') {
      ordered.push(group);
    }
  }
  return ordered;
}

export function filterNotes(notes: PersonalNote[], query: string): PersonalNote[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return notes;
  return notes.filter((note) =>
    [note.title, note.content, note.date, note.lastModified].some((field) =>
      field.toLowerCase().includes(normalized),
    ),
  );
}
