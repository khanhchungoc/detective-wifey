import { describe, expect, it } from 'vitest';
import { calculateYarnStringCurve, getEstimatedCardHeight } from '../../graphEngine';
import type { PlacedNode } from '../../types';
import { findNewKeyEdgeIds } from './keyMatchRule';

describe('string between two pins', () => {
  it('runs from pin to pin and only sags downwards', () => {
    const { pathD, mid } = calculateYarnStringCurve(100, 300, 500, 300, true);
    expect(pathD.startsWith('M 100 300 ')).toBe(true);
    expect(pathD.endsWith(' 500 300')).toBe(true);
    expect(mid[0]).toBe(300);
    expect(mid[1]).toBeGreaterThan(300);
    expect(mid[1]).toBeLessThan(320);
  });

  it('hangs in a straight line when one pin is right below the other', () => {
    const { cx, mid } = calculateYarnStringCurve(688, 203, 688, 615, false);
    expect(cx).toBe(688);
    expect(mid[0]).toBe(688);
  });
});

describe('card height estimate', () => {
  it('reserves more height for longer evidence', () => {
    const node = (subtitle: string): PlacedNode => ({ nodeId: 'n', type: 'record_clue', label: 'x', subtitle, x: 0, y: 0 });
    expect(getEstimatedCardHeight(node('a\nb\nc\nd\ne'))).toBeGreaterThan(getEstimatedCardHeight(node('a')));
  });
});

describe('KHOP trigger rule', () => {
  it('stays quiet on first mount, so restored links never stamp', () => {
    expect(findNewKeyEdgeIds(null, ['e1', 'e2'])).toEqual([]);
  });

  it('reports only links that were not verified before', () => {
    expect(findNewKeyEdgeIds(new Set(['e1']), ['e1', 'e2'])).toEqual(['e2']);
    expect(findNewKeyEdgeIds(new Set(['e1', 'e2']), ['e1'])).toEqual([]);
  });
});
