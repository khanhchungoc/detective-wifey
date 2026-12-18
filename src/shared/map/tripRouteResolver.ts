import { record, records, textFields } from '../data/read';
import { resolveCauGiayPlace } from './placeCatalog';
import { solveTripRoute } from './routeSolver';
import type { RideServiceKind, RideStatus, SolvedTripRoute } from './types';

export interface ResolvedRideRouteCardData {
  tripId: string;
  pickupLabel: string;
  dropoffLabel: string;
  route: SolvedTripRoute;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown): string | undefined {
  const normalized = text(value);
  return normalized || undefined;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => text(item)).filter(Boolean);
}

/**
 * Strips a balanced trailing parenthetical address suffix such as
 * "Indochina Plaza · 241 Xuân Thủy (Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy)"
 * -> "Indochina Plaza · 241 Xuân Thủy".
 */
export function stripTrailingAddressParens(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.endsWith(')')) return trimmed;

  let depth = 0;
  for (let i = trimmed.length - 1; i >= 0; i -= 1) {
    const ch = trimmed[i];
    if (ch === ')') {
      depth += 1;
    } else if (ch === '(') {
      depth -= 1;
      if (depth === 0) {
        if (i === 0) return trimmed;
        const prefix = trimmed.slice(0, i).trim();
        return prefix || trimmed;
      }
    }
  }
  return trimmed;
}

function inferStatus(row: Record<string, unknown>, cost: string, dropoff: string, driver: string): RideStatus {
  const explicit = text(row.status).toLowerCase();
  if (explicit === 'cancelled' || explicit === 'canceled' || explicit.includes('hủy')) {
    return 'cancelled';
  }
  if (explicit === 'completed' || explicit.includes('hoàn thành')) {
    return 'completed';
  }
  const combined = `${dropoff} ${driver}`.toLowerCase();
  if (combined.includes('hủy') || cost === '0đ' || cost === '0 đ') {
    return 'cancelled';
  }
  return 'completed';
}

function inferServiceKind(row: Record<string, unknown>, pickup: string, dropoff: string, driver: string): RideServiceKind {
  const explicitService = text(row.serviceType).toLowerCase();
  const explicitVehicle = text(row.vehicleType).toLowerCase();

  if (explicitService === 'express' || explicitService === 'delivery' || explicitVehicle.includes('express')) {
    return 'express';
  }
  if (explicitVehicle.includes('car') || explicitVehicle.includes('ô tô') || explicitVehicle.includes('4 chỗ')) {
    return 'car';
  }
  if (explicitVehicle.includes('bike') || explicitVehicle.includes('xe máy')) {
    return 'bike';
  }

  const combined = `${pickup} ${dropoff} ${driver}`.toLowerCase();
  if (
    combined.includes('giao ') ||
    combined.includes('cà phê') ||
    combined.includes('cơm ') ||
    combined.includes('bưu phẩm') ||
    combined.includes('yến sào')
  ) {
    return 'express';
  }
  if (
    combined.includes('grapcar') ||
    combined.includes('ô tô') ||
    combined.includes('4 chỗ') ||
    combined.includes('7 chỗ') ||
    combined.includes('sân bay') ||
    combined.includes('khách sạn')
  ) {
    return 'car';
  }
  return 'bike';
}

function parseWaypoints(rawWaypoints: unknown): { nodeIds: string[]; labels: string[] } {
  if (!Array.isArray(rawWaypoints)) return { nodeIds: [], labels: [] };
  const nodeIds: string[] = [];
  const labels: string[] = [];

  for (const item of rawWaypoints) {
    if (typeof item === 'string') {
      const place = resolveCauGiayPlace(item, undefined, 'dropoff');
      nodeIds.push(place.node.id);
      labels.push(place.shortLabel);
    } else if (item && typeof item === 'object') {
      const rec = record(item);
      const nodeId = optionalText(rec.nodeId);
      const label = optionalText(rec.label) || optionalText(rec.name) || '';
      const place = resolveCauGiayPlace(label, nodeId, 'dropoff', optionalText(rec.address));
      nodeIds.push(place.node.id);
      labels.push(label || place.shortLabel);
    }
  }
  return { nodeIds, labels };
}

/**
 * Builds a lookup map of tripId -> solved Cau Giay route and concise labels from raw case ride-hailing data.
 */
export function buildRideRouteLookup(rawRideData: unknown): Map<string, ResolvedRideRouteCardData> {
  const lookup = new Map<string, ResolvedRideRouteCardData>();
  if (!rawRideData || typeof rawRideData !== 'object') return lookup;

  const data = record(rawRideData);
  const rawTrips = Array.isArray(data.trips)
    ? records(data.trips)
    : records(data.activities);

  rawTrips.forEach((row, index) => {
    const base = textFields(row, ['id', 'driver', 'cost', 'pickup', 'dropoff'] as const);
    const tripId = base.id || text(row.activityId) || `trip-${index}`;
    const pickup = base.pickup || text(row.pickupLocation) || '-';
    const dropoff = base.dropoff || text(row.dropoffLocation) || text(row.deliveryAddress) || '-';
    const explicitDriver = base.driver || text(row.driverName);
    const cost = base.cost || (typeof row.totalFare === 'number' ? `${row.totalFare}đ` : text(row.totalFare));

    const pickupPlace = resolveCauGiayPlace(
      pickup,
      optionalText(row.pickupNodeId),
      'pickup',
      optionalText(row.pickupAddress),
    );
    const dropoffPlace = resolveCauGiayPlace(
      dropoff,
      optionalText(row.dropoffNodeId),
      'dropoff',
      optionalText(row.dropoffAddress),
    );

    const explicitWaypointIds = stringList(row.waypointNodeIds);
    const explicitWaypointLabels = stringList(row.waypointLabels);
    const parsedWaypoints = parseWaypoints(row.waypoints);

    const waypointNodeIds = explicitWaypointIds.length > 0 ? explicitWaypointIds : parsedWaypoints.nodeIds;
    const waypointLabels = explicitWaypointLabels.length > 0 ? explicitWaypointLabels : parsedWaypoints.labels;
    const serviceKind = inferServiceKind(row, pickup, dropoff, explicitDriver);
    const status = inferStatus(row, cost, dropoff, explicitDriver);

    const route = solveTripRoute({
      pickupNodeId: pickupPlace.node.id,
      pickupLabel: pickupPlace.shortLabel,
      pickupAddress: pickupPlace.address,
      dropoffNodeId: dropoffPlace.node.id,
      dropoffLabel: dropoffPlace.shortLabel,
      dropoffAddress: dropoffPlace.address,
      waypointNodeIds,
      waypointLabels,
      approachNodeId: optionalText(row.approachNodeId) || optionalText(row.driverStartNodeId),
      explicitRouteNodeIds: stringList(row.routeNodeIds),
      serviceKind,
      status,
      distance: optionalText(row.distance),
      durationText: optionalText(row.duration) || optionalText(row.durationText),
    });

    const pickupLabel = stripTrailingAddressParens(pickup) || pickupPlace.shortLabel;
    const dropoffLabel = stripTrailingAddressParens(dropoff) || dropoffPlace.shortLabel;

    lookup.set(tripId, {
      tripId,
      pickupLabel: pickupLabel === '-' ? pickupPlace.shortLabel : pickupLabel,
      dropoffLabel: dropoffLabel === '-' ? dropoffPlace.shortLabel : dropoffLabel,
      route,
    });
  });

  return lookup;
}

function extractLabeledLine(lines: readonly string[], prefix: string): string {
  const match = lines.find((line) => line.startsWith(prefix));
  return match ? match.slice(prefix.length).trim() : '';
}

function parseRouteFromSnippetText(entryId: string, content: string): ResolvedRideRouteCardData | null {
  const trimmed = content.trim();
  if (!trimmed) return null;

  const lines = trimmed.split('\n').map((line) => line.trim()).filter(Boolean);
  let rawPickup = extractLabeledLine(lines, 'Điểm đón:');
  let rawDropoff = extractLabeledLine(lines, 'Điểm đến:');

  if (!rawPickup || !rawDropoff) {
    const tripLine = extractLabeledLine(lines, 'Chuyến:');
    const arrowMatch = /^(.+?)\s*->\s*(.+?)(?:\s*\([^)]*\))?$/.exec(tripLine);
    if (arrowMatch) {
      rawPickup = rawPickup || arrowMatch[1].trim();
      rawDropoff = rawDropoff || arrowMatch[2].trim();
    }
  }

  if (!rawPickup || !rawDropoff) return null;

  const pickupLabel = stripTrailingAddressParens(rawPickup);
  const dropoffLabel = stripTrailingAddressParens(rawDropoff);

  const rawWaypointLine = extractLabeledLine(lines, 'Điểm dừng:');
  const waypointLabels: string[] = [];
  const waypointNodeIds: string[] = [];
  if (rawWaypointLine) {
    for (const part of rawWaypointLine.split('->')) {
      const cleaned = stripTrailingAddressParens(part);
      if (!cleaned) continue;
      const place = resolveCauGiayPlace(cleaned, undefined, 'dropoff');
      waypointNodeIds.push(place.node.id);
      waypointLabels.push(cleaned || place.shortLabel);
    }
  }

  const pickupPlace = resolveCauGiayPlace(pickupLabel, undefined, 'pickup');
  const dropoffPlace = resolveCauGiayPlace(dropoffLabel, undefined, 'dropoff');
  const serviceLine = extractLabeledLine(lines, 'Dịch vụ:').toLowerCase();
  const routeLine = extractLabeledLine(lines, 'Lộ trình:');
  const isCancelled = trimmed.toLowerCase().includes('đã hủy');

  const serviceKind: RideServiceKind = serviceLine.includes('express')
    ? 'express'
    : serviceLine.includes('car') || serviceLine.includes('4 chỗ') || serviceLine.includes('ô tô')
      ? 'car'
      : 'bike';

  let durationText: string | undefined;
  let distance: string | undefined;
  if (routeLine) {
    const parts = routeLine.split('·').map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2) {
      durationText = parts[0];
      distance = parts[1];
    }
  }

  const route = solveTripRoute({
    pickupNodeId: pickupPlace.node.id,
    pickupLabel: pickupPlace.shortLabel,
    pickupAddress: pickupPlace.address,
    dropoffNodeId: dropoffPlace.node.id,
    dropoffLabel: dropoffPlace.shortLabel,
    dropoffAddress: dropoffPlace.address,
    waypointNodeIds,
    waypointLabels,
    serviceKind,
    status: isCancelled ? 'cancelled' : 'completed',
    distance,
    durationText,
  });

  return {
    tripId: entryId,
    pickupLabel: pickupLabel || pickupPlace.shortLabel,
    dropoffLabel: dropoffLabel || dropoffPlace.shortLabel,
    route,
  };
}

/**
 * Resolves a ride-hailing timeline entry into its Cau Giay route and concise pickup/dropoff labels.
 */
export function resolveRideRouteFromEntry(
  entryId: string,
  content: string,
  routeLookup?: ReadonlyMap<string, ResolvedRideRouteCardData>,
  fallbackRecordRefId?: string,
): ResolvedRideRouteCardData | null {
  if (routeLookup) {
    const direct =
      routeLookup.get(entryId) ??
      routeLookup.get(entryId.replace(/^notif-/, ''));
    if (direct) return direct;

    if (entryId === 'single_entry' && fallbackRecordRefId) {
      const byRef =
        routeLookup.get(fallbackRecordRefId) ??
        routeLookup.get(fallbackRecordRefId.replace(/^notif-/, ''));
      if (byRef) return byRef;
    }
  }

  return parseRouteFromSnippetText(entryId, content);
}
