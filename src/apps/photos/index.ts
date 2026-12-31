import { lazy } from 'react';
import { IoImages } from 'react-icons/io5';
import { collectStrings } from '../../shared/data/collectStrings';
import type { AppDefinition } from '../../shared/contracts/app-contracts';
import photosIcon from './assets/photos-icon.svg';

const loadPhotosApp = () => import('./PhotosApp').then(m => ({ default: m.PhotosApp }));
const LazyPhotosApp = lazy(loadPhotosApp);

export const appDefinition: AppDefinition = {
  appId: 'photos',
  dataKeys: ['photos'],
  displayName: 'Ảnh',
  icon: IoImages,
  iconAsset: photosIcon,
  themeGradient: 'from-amber-400 via-rose-500 to-indigo-600',
  themeColor: '#000000',
  bottomBarColor: '#000000',
  isLocked: false,
  component: LazyPhotosApp,
  preload: loadPhotosApp,
  media: data => import('./data').then(m =>
    collectStrings(m.readPhotosData(data.appsData.photos), ['thumbnailUrl', 'highResUrl', 'src', 'videoUrl'])),
};
