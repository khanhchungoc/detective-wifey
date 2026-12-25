import type { ComponentType } from 'react';
import { AppDefinition, AppId, VirtualAppProps } from '../shared/contracts/app-contracts';

import { appDefinition as internetMessaging } from '../apps/internet-messaging';
import { appDefinition as banking } from '../apps/banking';
import { appDefinition as ecommerce } from '../apps/ecommerce';
import { appDefinition as rideHailing } from '../apps/ride-hailing';
import { appDefinition as webBrowser } from '../apps/web-browser';
import { appDefinition as photos } from '../apps/photos';
import { appDefinition as comms, phoneDefinition, messagesDefinition } from '../apps/comms';
import { appDefinition as personalNotes } from '../apps/personal-notes';
import { appDefinition as email } from '../apps/email';
import { appDefinition as professionalNetwork } from '../apps/professional-network';
import { appDefinition as teamCollaboration } from '../apps/team-collaboration';

/**
 * Pluggable App Registry mapping all 11 registered parody applications.
 * Conforms to Open/Closed Principle (OCP) and Registry Pattern.
 */
export const APP_REGISTRY: Record<string, AppDefinition> = {
  'ecommerce': ecommerce,
  'ride-hailing': rideHailing,
  'web-browser': webBrowser,
  'photos': photos,
  'email': email,
  'professional-network': professionalNetwork,
  'team-collaboration': teamCollaboration,
  'personal-notes': personalNotes,
  'internet-messaging': internetMessaging,
  'banking': banking,
  'comms': comms,
  'phone': phoneDefinition,
  'messages': messagesDefinition,
};

/**
 * Fast access apps that mount into the frosted dock across all levels.
 */
export const DOCK_APP_IDS: AppId[] = [
  'phone',
  'internet-messaging',
  'banking',
  'messages',
];

/**
 * Upper grid apps that mount into the SpringBoard launcher grid across all levels.
 */
export const UPPER_GRID_APP_IDS: AppId[] = [
  'ecommerce',
  'ride-hailing',
  'web-browser',
  'photos',
  'email',
  'professional-network',
  'team-collaboration',
  'personal-notes',
];

/**
 * Full 12-app layout order (8 upper grid apps + 4 dock apps).
 */
export const ALL_LAUNCHER_APP_IDS: AppId[] = [
  ...UPPER_GRID_APP_IDS,
  ...DOCK_APP_IDS,
];

export function getAppDefinition(appId: AppId): AppDefinition | undefined {
  return APP_REGISTRY[appId];
}

export function getAllApps(): AppDefinition[] {
  return Object.values(APP_REGISTRY);
}

const preloadedApps = new Set<string>();
const loadedComponents = new Map<string, ComponentType<VirtualAppProps>>();

/** Warm lazy micro-app chunks while idle on lockscreen/homescreen so first tap never stalls transitions. */
export function preloadApps(appIds: Iterable<string>): void {
  for (const appId of appIds) {
    if (preloadedApps.has(appId)) continue;
    preloadedApps.add(appId);
    void APP_REGISTRY[appId]?.preload?.().then(module => {
      loadedComponents.set(appId, module.default);
    }).catch(() => {
      preloadedApps.delete(appId);
    });
  }
}

/**
 * The downloaded app, or its lazy version while the download still runs. A lazy component always shows
 * its placeholder first, and the opening animation would capture that empty screen.
 */
export function getAppComponent(appId: string): ComponentType<VirtualAppProps> {
  return loadedComponents.get(appId) ?? APP_REGISTRY[appId].component;
}
