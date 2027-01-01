import { lazy } from 'react';
import { IoCall, IoChatbubble } from 'react-icons/io5';
import type { AppDefinition } from '../../shared/contracts/app-contracts';

const loadCommsApp = () => import('./CommsApp').then(m => ({ default: m.CommsApp }));
const loadMessagesApp = () => import('./MessagesApp').then(m => ({ default: m.MessagesApp }));
const LazyCommsApp = lazy(loadCommsApp);
const LazyMessagesApp = lazy(loadMessagesApp);

export const phoneDefinition: AppDefinition = {
  appId: 'phone',
  dataKeys: ['comms', 'phone', 'messages'],
  displayName: 'Điện thoại',
  icon: IoCall,
  themeGradient: 'from-green-400 to-green-600',
  themeColor: '#FFFFFF',
  bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: LazyCommsApp,
  preload: loadCommsApp,
};

export const appDefinition: AppDefinition = {
  ...phoneDefinition,
  appId: 'comms',
};

export const messagesDefinition: AppDefinition = {
  appId: 'messages',
  dataKeys: ['comms', 'phone', 'messages'],
  displayName: 'Tin nhắn',
  icon: IoChatbubble,
  themeGradient: 'from-green-400 to-green-600',
  themeColor: '#FFFFFF',
  bottomBarColor: '#FFFFFF',
  isLocked: false,
  component: LazyMessagesApp,
  preload: loadMessagesApp,
  media: caseData => import('./media').then(m => m.messagesMedia(caseData)),
};
