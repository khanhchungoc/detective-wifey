import { lazy } from 'react';
import { IoCompass } from 'react-icons/io5';
import type { AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';
import webBrowserIcon from './assets/web-browser-icon.svg';

const BRAND = getAppBrand('web-browser');
const loadWebBrowserApp = () =>
  import('./WebBrowserApp').then(m => ({ default: m.WebBrowserApp }));
const LazyWebBrowserApp = lazy(loadWebBrowserApp);

export const appDefinition: AppDefinition = {
  dataKeys: ['web-browser'],
  appId: 'web-browser',
  displayName: BRAND.brandName,
  icon: IoCompass,
  iconAsset: webBrowserIcon,
  themeGradient: 'from-sky-500 to-blue-700',
  themeColor: '#007AFF',
  bottomBarColor: '#0B1329',
  isLocked: false,
  component: LazyWebBrowserApp,
  preload: loadWebBrowserApp,
};
