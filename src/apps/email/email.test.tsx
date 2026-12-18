import { describe, expect, it } from 'vitest';
import { appDefinition as indexAppDef } from './index';
import { appDefinition as componentAppDef } from './EmailApp';

describe('GeeMail (email) appDefinition', () => {
  it('exports consistent appDefinition with GeeMail parody SVG iconAsset', () => {
    expect(indexAppDef.appId).toBe('email');
    expect(indexAppDef.displayName).toBe('GeeMail');
    expect(indexAppDef.iconAsset).toBeTruthy();
    expect(typeof indexAppDef.iconAsset).toBe('string');
    expect(componentAppDef.iconAsset).toBe(indexAppDef.iconAsset);
  });
});
