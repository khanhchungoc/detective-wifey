export type RideServiceKind = 'car' | 'bike' | 'express';

export type RideStatus = 'completed' | 'cancelled';

export type RoadTier = 'highway' | 'primary' | 'secondary' | 'alley';

export type LandmarkCategory =
  | 'home'
  | 'office'
  | 'cafe'
  | 'restaurant'
  | 'hotel'
  | 'mall'
  | 'sports'
  | 'service'
  | 'transit'
  | 'park';

export interface CauGiayNode {
  id: string;
  name: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  landmark?: {
    shortLabel: string;
    address: string;
    category: LandmarkCategory;
  };
}

export interface CauGiayEdge {
  from: string;
  to: string;
  streetName: string;
  tier: RoadTier;
  /** Optional intermediate bend points for curved avenues or alleys. */
  via?: ReadonlyArray<readonly [number, number]>;
}

export interface MapPolygonFeature {
  id: string;
  name: string;
  kind: 'park' | 'water' | 'campus';
  points: ReadonlyArray<readonly [number, number]>;
  labelPos?: readonly [number, number];
}

export interface MapPolylineFeature {
  id: string;
  name: string;
  kind: 'river' | 'bridge';
  points: ReadonlyArray<readonly [number, number]>;
  width: number;
}

export interface MapStreetLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  angle: number;
  tier: RoadTier;
}

export interface RoutePoint {
  x: number;
  y: number;
}

export interface SolvedRouteLeg {
  id: string;
  kind: 'approach' | 'primary' | 'cancelled';
  fromLabel: string;
  toLabel: string;
  nodeIds: string[];
  points: RoutePoint[];
  distanceKm: number;
  durationMinutes: number;
  distanceText: string;
  durationText: string;
  pillAnchor: RoutePoint;
  streetNames: string[];
}

export interface SolvedTripRoute {
  legs: SolvedRouteLeg[];
  primaryLeg: SolvedRouteLeg;
  approachLeg?: SolvedRouteLeg;
  stops: Array<{
    order: number;
    nodeId: string;
    label: string;
    address: string;
    x: number;
    y: number;
    kind: 'pickup' | 'waypoint' | 'dropoff';
  }>;
  bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
  totalDistanceKm: number;
  totalDurationMinutes: number;
  distanceText: string;
  durationText: string;
  streetSummary: string;
}
