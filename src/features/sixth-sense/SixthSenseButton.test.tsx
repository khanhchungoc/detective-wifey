import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { loadCase } from '../case-runtime';
import { SixthSenseButton } from './SixthSenseButton';
import { COOLDOWN_MS, MAX_USES } from './sixthSense';

afterEach(() => { vi.useRealTimers(); });

const markup = (used: number, msLeft: number) => renderToStaticMarkup(createElement(SixthSenseButton, {
  caseConfig: loadCase('case_00'), tags: [], freePress: false, onSpend: () => {},
  state: { used, cooldownUntil: Date.now() + msLeft },
}));

it('fills the eye with the cooldown and stays empty with no use left', () => {
  vi.useFakeTimers();
  expect(markup(0, 0)).toContain('data-cooldown-fill="1.00"');
  expect(markup(1, COOLDOWN_MS / 2)).toContain('data-cooldown-fill="0.50"');
  expect(markup(1, COOLDOWN_MS)).toContain('data-cooldown-fill="0.00"');
  expect(markup(MAX_USES, 0)).toContain('data-cooldown-fill="0.00"');
});
