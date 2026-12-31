type Row = Record<string, unknown>;

/** Story times are local clock values; they are compared as "UTC" numbers so no time zone applies. */
export interface StoryMoment {
  at: number;
  hasTime: boolean;
}

const DATE = /(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/;
const CLOCK = /(\d{1,2}):(\d{2})/;
const HALF_YEAR_MS = 183 * 24 * 60 * 60 * 1000;

/** When a record happened, or undefined when it carries no date. Yearless dates belong to the story year. */
export function recordMoment(record: Row, narrativeDate: string): StoryMoment | undefined {
  const texts = ['timestamp', 'orderDate', 'date', 'lastMessageTimestamp', 'time']
    .map((key) => record[key])
    .filter((value): value is string => typeof value === 'string');
  const dated = texts.find((value) => DATE.test(value));
  if (!dated) return undefined;
  const [, day, month, year] = DATE.exec(dated)!;
  const clock = CLOCK.exec(dated) ?? texts.map((value) => CLOCK.exec(value)).find(Boolean);
  const toTime = (y: number) => Date.UTC(y, Number(month) - 1, Number(day), Number(clock?.[1] ?? 0), Number(clock?.[2] ?? 0));
  const storyYear = Number(narrativeDate.slice(0, 4));
  let at = toTime(Number(year ?? storyYear));
  // "20/12" seen from a January story is last year's record, not a future one.
  if (!year && at - Date.parse(`${narrativeDate}T00:00:00Z`) > HALF_YEAR_MS) at = toTime(storyYear - 1);
  return { at, hasTime: Boolean(clock) };
}
