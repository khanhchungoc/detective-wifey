import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { VirtualAppProps } from '../shared/contracts/app-contracts';
import { APP_REGISTRY, getAppComponent, preloadApps } from './appRegistry';
import { RetainedApp } from './RetainedAppView';

const props = { caseData: {}, onTagSuspect: () => {}, onReturnHome: () => {}, unlockedChallenges: new Set() } as unknown as VirtualAppProps;

describe('RetainedApp', () => {
  it('opens a downloaded app without its empty placeholder', async () => {
    const Loaded = () => createElement('p', null, 'app content');
    const lazyComponent = APP_REGISTRY.photos.component;
    vi.spyOn(APP_REGISTRY.photos, 'preload').mockResolvedValue({ default: Loaded });
    expect(getAppComponent('photos')).toBe(lazyComponent);

    preloadApps(['photos']);
    await vi.waitFor(() => expect(getAppComponent('photos')).toBe(Loaded));

    const html = renderToStaticMarkup(createElement(RetainedApp, { ...props, appId: 'photos', active: true }));
    expect(html).toContain('app content');
    expect(html).not.toContain('aria-busy');
  });

  it('is memoized, so unrelated game updates skip retained apps', () => {
    expect((RetainedApp as unknown as { $$typeof: symbol }).$$typeof).toBe(Symbol.for('react.memo'));
  });
});
