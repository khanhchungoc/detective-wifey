import { number, record, records, textFields } from '../../shared/data/read';
import type { UniversalEvidenceItem } from '../../features/investigation';
import { resolveCauGiayPlace } from '../../shared/map/placeCatalog';
import { solveTripRoute } from '../../shared/map/routeSolver';
import type {
  ActivityFilter,
  RideHailingData,
  RideNotification,
  RideServiceKind,
  RideStatus,
  RideTrip,
  TripDateGroup,
} from './types';

const moneyFormatter = new Intl.NumberFormat('vi-VN');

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

function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function formatFare(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${moneyFormatter.format(value)}đ`;
  }
  const str = text(value);
  return str || '0đ';
}

function extractTimeParts(rawTime: string, index: number): {
  displayTime: string;
  dateKey: string;
  dateLabel: string;
  sortOrder: number;
} {
  const trimmed = rawTime.trim();
  const fullMatch = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(\d{1,2}):(\d{2})/.exec(trimmed);
  if (fullMatch) {
    const day = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const year = Number(fullMatch[3] || 2026);
    const hour = Number(fullMatch[4]);
    const minute = Number(fullMatch[5]);
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const mon = String(month).padStart(2, '0');
    return {
      displayTime: `${hh}:${mm}`,
      dateKey: `${year}-${mon}-${dd}`,
      dateLabel: `${day} thg ${month} ${year}`,
      sortOrder: year * 1e8 + month * 1e6 + day * 1e4 + hour * 100 + minute,
    };
  }

  const relativeMatch = /^(\d{1,2}:\d{2})\s*[-·]\s*(.+)$/.exec(trimmed);
  if (relativeMatch) {
    return {
      displayTime: relativeMatch[1],
      dateKey: relativeMatch[2].trim(),
      dateLabel: relativeMatch[2].trim(),
      sortOrder: -index,
    };
  }

  return {
    displayTime: trimmed || '--:--',
    dateKey: 'recent',
    dateLabel: 'Gần đây',
    sortOrder: -index,
  };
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

function serviceLabelForKind(kind: RideServiceKind, explicitVehicle?: string): string {
  if (explicitVehicle) return explicitVehicle;
  switch (kind) {
    case 'car':
      return 'GrapCar - 4 chỗ';
    case 'express':
      return 'GrapExpress';
    case 'bike':
    default:
      return 'GrapBike';
  }
}

function extractPaymentMethod(row: Record<string, unknown>, driver: string): string {
  const explicit = optionalText(row.paymentMethod);
  if (explicit) return explicit;
  if (driver.toLowerCase().includes('số dư ví') || driver.toLowerCase().includes('ví')) {
    return 'Ví GrapPay';
  }
  return 'Ví GrapPay';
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

function normalizeTrip(row: Record<string, unknown>, index: number): RideTrip {
  const base = textFields(row, [
    'id',
    'driver',
    'time',
    'cost',
    'pickup',
    'dropoff',
    'suspectName',
  ] as const);

  const id = base.id || text(row.activityId) || `trip-${index}`;
  const rawTime = base.time || text(row.timestamp);
  const cost = base.cost || formatFare(row.totalFare);
  const pickup = base.pickup || text(row.pickupLocation) || '-';
  const dropoff = base.dropoff || text(row.dropoffLocation) || text(row.deliveryAddress) || '-';
  const explicitDriver = base.driver || text(row.driverName);
  const vehiclePlate = optionalText(row.licensePlate) || optionalText(row.vehiclePlate);
  const serviceKind = inferServiceKind(row, pickup, dropoff, explicitDriver);
  const status = inferStatus(row, cost, dropoff, explicitDriver);
  const serviceLabel = serviceLabelForKind(serviceKind, optionalText(row.vehicleType));
  const timeParts = extractTimeParts(rawTime, index);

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
  const explicitDistance = optionalText(row.distance);
  const explicitDuration = optionalText(row.duration) || optionalText(row.durationText);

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
    distance: explicitDistance,
    durationText: explicitDuration,
  });

  return {
    id,
    driver: explicitDriver || 'Thanh toán bằng số dư ví',
    time: rawTime,
    displayTime: timeParts.displayTime,
    dateKey: timeParts.dateKey,
    dateLabel: timeParts.dateLabel,
    sortOrder: timeParts.sortOrder,
    cost,
    pickup,
    dropoff,
    pickupLabel: pickupPlace.shortLabel,
    dropoffLabel: dropoffPlace.shortLabel,
    pickupAddress: pickupPlace.address,
    dropoffAddress: dropoffPlace.address,
    serviceKind,
    serviceLabel,
    status,
    paymentMethod: extractPaymentMethod(row, explicitDriver),
    vehiclePlate,
    distance: explicitDistance ?? route.distanceText,
    duration: explicitDuration ?? route.durationText,
    driverNote: optionalText(row.driverNote),
    routeEvidenceNote: optionalText(row.routeEvidenceNote) || optionalText(row.routeNote),
    recipientName: optionalText(row.recipientName),
    packageDescription: optionalText(row.packageDescription),
    suspectName: optionalText(base.suspectName),
    clueRefId: optionalText(row.clueRefId),
    route,
  };
}

function buildNotificationsFromTrips(trips: RideTrip[], rawNotifications: unknown): RideNotification[] {
  const explicit = records(rawNotifications).map((row, index) => ({
    id: text(row.id) || `notif-${index}`,
    title: text(row.title) || 'Cập nhật chuyến đi',
    body: text(row.body) || text(row.snippet) || '-',
    time: text(row.time) || text(row.timestamp) || '',
    tripId: optionalText(row.tripId),
    isUnread: row.isUnread === true,
    clueRefId: optionalText(row.clueRefId),
    suspectName: optionalText(row.suspectName),
  }));

  if (explicit.length > 0) return explicit;

  return trips.slice(0, 6).map((trip) => ({
    id: `notif-${trip.id}`,
    tripId: trip.id,
    title: trip.status === 'cancelled'
      ? `Chuyến ${trip.serviceLabel} đã hủy`
      : `Hoàn thành ${trip.serviceLabel} · ${trip.cost}`,
    body: `${trip.pickup} -> ${trip.dropoff}`,
    time: trip.time,
    isUnread: false,
    clueRefId: trip.clueRefId,
    suspectName: trip.suspectName,
  }));
}

export function readAppData(value: unknown): RideHailingData {
  const data = record(value);
  const rawTrips = Array.isArray(data.trips)
    ? records(data.trips)
    : records(data.activities);
  const trips = rawTrips.map((row, index) => normalizeTrip(row, index));

  return {
    unreadBadge: Math.max(0, Math.floor(number(data.unreadBadge))),
    trips,
    notifications: buildNotificationsFromTrips(trips, data.notifications),
  };
}

export function filterTrips(
  trips: readonly RideTrip[],
  filter: ActivityFilter,
  query = '',
): RideTrip[] {
  const normalizedQuery = stripVietnameseAccents(query.trim());

  return trips.filter((trip) => {
    if (filter === 'ride' && trip.serviceKind === 'express') return false;
    if (filter === 'express' && trip.serviceKind !== 'express') return false;
    if (filter === 'cancelled' && trip.status !== 'cancelled') return false;

    if (!normalizedQuery) return true;
    const haystack = stripVietnameseAccents(
      [
        trip.serviceLabel,
        trip.pickup,
        trip.dropoff,
        trip.pickupAddress,
        trip.dropoffAddress,
        trip.route.streetSummary,
        trip.driver,
        trip.cost,
        trip.time,
        trip.driverNote,
      ]
        .filter(Boolean)
        .join(' '),
    );
    return haystack.includes(normalizedQuery);
  });
}

export function groupTripsByDate(trips: readonly RideTrip[]): TripDateGroup[] {
  const groups: TripDateGroup[] = [];
  const map = new Map<string, TripDateGroup>();

  for (const trip of trips) {
    const existing = map.get(trip.dateKey);
    if (existing) {
      existing.trips.push(trip);
    } else {
      const group: TripDateGroup = {
        key: trip.dateKey,
        label: trip.dateLabel,
        trips: [trip],
      };
      map.set(trip.dateKey, group);
      groups.push(group);
    }
  }

  return groups;
}

export function buildTripEvidenceItem(
  trip: RideTrip,
  caseId: string,
): UniversalEvidenceItem {
  const subtitle = [trip.time, trip.cost].filter(Boolean).join(' · ');
  const waypointStops = trip.route.stops.filter((stop) => stop.kind === 'waypoint');
  const snippetLines = [
    `Dịch vụ: ${trip.serviceLabel}`,
    `Điểm đón: ${trip.pickup} (${trip.pickupAddress})`,
    waypointStops.length > 0
      ? `Điểm dừng: ${waypointStops.map((stop) => `${stop.label} (${stop.address})`).join(' -> ')}`
      : '',
    `Điểm đến: ${trip.dropoff} (${trip.dropoffAddress})`,
    trip.route.streetSummary ? `Tuyến đường: ${trip.route.streetSummary}` : '',
    `Lộ trình: ${trip.route.durationText} · ${trip.route.distanceText}`,
    `Chi tiết: ${trip.driver}`,
    `Cước phí: ${trip.cost}`,
    trip.driverNote ? `Ghi chú: ${trip.driverNote}` : '',
    trip.routeEvidenceNote ? `Ghi nhận bản đồ: ${trip.routeEvidenceNote}` : '',
  ].filter(Boolean);

  const title = `${trip.serviceLabel}: ${trip.pickup} -> ${trip.dropoff}`;
  const snippet = snippetLines.join('\n');
  const suspectToTag = trip.suspectName || trip.dropoff || 'Chuyến đi Grap';

  return {
    title,
    profileName: trip.serviceLabel,
    subtitle,
    snippet,
    suspectToTag,
    kind: 'transaction',
    eventTime: trip.time,
    rawTimestamp: trip.time,
    source: {
      caseId,
      recordId: trip.id,
      clueRefId: trip.clueRefId,
      title,
      snippet,
      subtitle,
      kind: 'transaction',
      rawTimestamp: trip.time,
    },
  };
}

export function buildRouteStopEvidenceItem(
  trip: RideTrip,
  stopIndex: number,
  caseId: string,
): UniversalEvidenceItem {
  const stop = trip.route.stops[stopIndex] ?? trip.route.stops[trip.route.stops.length - 1];
  const roleLabel =
    stop.kind === 'pickup' ? 'Điểm đón' : stop.kind === 'waypoint' ? 'Điểm dừng trung gian' : 'Điểm đến';
  const subtitle = [trip.time, `${trip.route.durationText} · ${trip.route.distanceText}`]
    .filter(Boolean)
    .join(' · ');
  const snippetLines = [
    `${roleLabel} (#${stop.order}): ${stop.label}`,
    `Địa chỉ: ${stop.address}`,
    trip.route.streetSummary ? `Qua các tuyến: ${trip.route.streetSummary}` : '',
    `Chuyến: ${trip.pickup} -> ${trip.dropoff} (${trip.cost})`,
    trip.routeEvidenceNote ? `Ghi nhận bản đồ: ${trip.routeEvidenceNote}` : '',
  ].filter(Boolean);

  const title = `${roleLabel} Grap: ${stop.label}`;
  const snippet = snippetLines.join('\n');
  const suspectToTag = trip.suspectName || stop.label || trip.dropoff;

  return {
    title,
    profileName: trip.serviceLabel,
    subtitle,
    snippet,
    suspectToTag,
    kind: 'transaction',
    eventTime: trip.time,
    rawTimestamp: trip.time,
    source: {
      caseId,
      recordId: trip.id,
      clueRefId: trip.clueRefId,
      title,
      snippet,
      subtitle,
      kind: 'transaction',
      rawTimestamp: trip.time,
    },
  };
}
