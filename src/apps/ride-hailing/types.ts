import type { SolvedTripRoute } from './map/types';

export type RideServiceKind = 'car' | 'bike' | 'express';

export type RideStatus = 'completed' | 'cancelled';

export type ActivityFilter = 'all' | 'ride' | 'express' | 'cancelled';

export type RideHailingTab = 'home' | 'activity' | 'notifications' | 'account';

export interface RideTrip {
  id: string;
  driver: string;
  time: string;
  displayTime: string;
  dateKey: string;
  dateLabel: string;
  sortOrder: number;
  cost: string;
  pickup: string;
  dropoff: string;
  pickupLabel: string;
  dropoffLabel: string;
  pickupAddress: string;
  dropoffAddress: string;
  serviceKind: RideServiceKind;
  serviceLabel: string;
  status: RideStatus;
  paymentMethod: string;
  vehiclePlate?: string;
  distance?: string;
  duration?: string;
  driverNote?: string;
  routeEvidenceNote?: string;
  recipientName?: string;
  packageDescription?: string;
  suspectName?: string;
  clueRefId?: string;
  route: SolvedTripRoute;
}

export interface RideNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  tripId?: string;
  isUnread?: boolean;
  clueRefId?: string;
  suspectName?: string;
}

export interface RideHailingData {
  unreadBadge: number;
  trips: RideTrip[];
  notifications: RideNotification[];
}

export interface TripDateGroup {
  key: string;
  label: string;
  trips: RideTrip[];
}

export interface RideServiceShortcut {
  id: string;
  label: string;
  iconKind: 'bike' | 'intercity' | 'express' | 'airport' | 'member' | 'gift' | 'selfdrive' | 'hourly';
}
