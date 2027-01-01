import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DateDivider } from './DateDivider';

const render = (time?: string, previous?: string) => renderToStaticMarkup(<DateDivider time={time} previous={previous} />);

describe('DateDivider', () => {
  it('shows the padded date above the first message of a new day', () => {
    expect(render('8/3/2027 16:02')).toContain('aria-label="08/03/2027"');
    expect(render('08/03/2027 08:05', '18/10/2026 06:10')).toContain('08/03/2027');
  });

  it('shows nothing on the same day or without a full date', () => {
    expect(render('08/03/2027 16:05', '8/3/2027 16:02')).toBe('');
    expect(render('16:05')).toBe('');
    expect(render()).toBe('');
  });
});
