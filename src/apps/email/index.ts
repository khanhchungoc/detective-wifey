import { lazy } from 'react';
import { IoMail } from 'react-icons/io5';
import type { AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';
import emailIcon from './assets/email-icon.svg';

const BRAND = getAppBrand('email');
const loadEmailApp = () => import('./EmailApp').then(m => ({ default: m.EmailApp }));
const LazyEmailApp = lazy(loadEmailApp);

export const appDefinition: AppDefinition = {
  dataKeys: ['email'],
  appId: 'email',
  displayName: BRAND.brandName,
  icon: IoMail,
  iconAsset: emailIcon,
  themeGradient: 'from-red-500 to-rose-600',
  themeColor: '#EA4335',
  bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: LazyEmailApp,
  preload: loadEmailApp,
};
