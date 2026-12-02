import { lazy } from 'react';
import { IoCar } from 'react-icons/io5';
import type { AppDefinition } from '../../shared/contracts/app-contracts';
import { getAppBrand } from '../../shared/branding';
import rideHailingIcon from './assets/ride-hailing-icon.svg';

const BRAND = getAppBrand('ride-hailing');
const loadRideHailingApp = () =>
  import('./RideHailingApp').then(m => ({ default: m.RideHailingApp }));
const LazyRideHailingApp = lazy(loadRideHailingApp);

export const appDefinition: AppDefinition = {
  dataKeys: ['ride-hailing'],
  appId: 'ride-hailing',
  displayName: BRAND.brandName,
  icon: IoCar,
  iconAsset: rideHailingIcon,
  themeGradient: 'from-emerald-500 to-green-600',
  themeColor: '#F3F4F6',
  bottomBarColor: '#F3F4F6',
  isLocked: false,
  component: LazyRideHailingApp,
  preload: loadRideHailingApp,
};
