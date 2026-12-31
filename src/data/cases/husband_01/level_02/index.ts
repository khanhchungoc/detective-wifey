import type { LevelContact } from '../../../../shared/contracts/case-schema';
import type { LevelChange } from '../../shared/composeLevel';
import { resolveLevel, type LevelParts } from '../../shared/resolveLevel';
import { husband01Master } from '../master';
import { parts as level01Parts } from '../level_01';
import changes from './changes.json';
import meta from './meta.json';
import contacts from './contacts.json';
import confrontationScript from './confrontation.json';
import internetMessaging from './apps/internet-messaging.json';
import banking from './apps/banking.json';
import ecommerce from './apps/ecommerce.json';
import phone from './apps/phone.json';
import messages from './apps/messages.json';
import rideHailing from './apps/ride-hailing.json';
import webBrowser from './apps/web-browser.json';
import photos from './apps/photos.json';

export const parts: LevelParts = {
  previous: level01Parts,
  changes: changes as LevelChange[],
  meta,
  contacts: contacts as LevelContact[],
  confrontationScript,
  apps: {
    'internet-messaging': internetMessaging,
    banking,
    ecommerce,
    phone,
    messages,
    'ride-hailing': rideHailing,
    'web-browser': webBrowser,
    photos,
  },
};

const level02 = resolveLevel(husband01Master, parts);

export default level02;
