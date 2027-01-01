import React from 'react';

const FULL_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/;

/** "DD/MM/YYYY" of a story timestamp, or '' when it carries no full date. */
function dayOf(timestamp = ''): string {
  const [, day, month, year] = FULL_DATE.exec(timestamp) ?? [];
  return year ? `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}` : '';
}

/** Line with the date, shown above the first chat message of each day. */
export const DateDivider: React.FC<{ time?: string; previous?: string }> = ({ time, previous }) => {
  const day = dayOf(time);
  if (!day || day === dayOf(previous)) return null;
  return (
    <div
      role="separator"
      aria-label={day}
      className="flex w-full items-center gap-2 py-1 text-ios-caption-1 font-medium tabular-nums text-slate-500 before:h-px before:flex-1 before:bg-slate-300 after:h-px after:flex-1 after:bg-slate-300"
    >
      {day}
    </div>
  );
};
