import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { loadCase } from '../../features/case-runtime';
import { StoryEvidenceTarget } from '../../features/investigation';
import { husbandFixture } from '../../tests/helpers/husbandFixture';
import {
  buildRouteStopEvidenceItem,
  buildTripEvidenceItem,
  filterTrips,
  groupTripsByDate,
  readAppData,
} from './data';
import { appDefinition as indexAppDef } from './index';
import { RideHailingApp, appDefinition as componentAppDef } from './RideHailingApp';
import { RideAccountView } from './components/RideAccountView';
import { RideActivityView } from './components/RideActivityView';
import { RideBottomNav } from './components/RideBottomNav';
import { RideCauGiayMap } from './components/RideCauGiayMap';
import { RideDetailSheet } from './components/RideDetailSheet';
import { OTHER_SERVICES, RideHomeView } from './components/RideHomeView';
import { RideNotificationsView } from './components/RideNotificationsView';
import { RideTripDetailView } from './components/RideTripDetailView';
import { CAU_GIAY_EDGES, CAU_GIAY_NODES } from '../../shared/map/cauGiayGraph';
import { findShortestStreetPath } from '../../shared/map/routeSolver';

describe('Grap (ride-hailing) data adapter & utilities', () => {
  it('exports consistent appDefinition with Grap iconAsset and light platinum theme chrome', () => {
    expect(indexAppDef.appId).toBe('ride-hailing');
    expect(indexAppDef.displayName).toBe('Grap');
    expect(indexAppDef.iconAsset).toBeTruthy();
    expect(indexAppDef.themeColor).toBe('#F3F4F6');
    expect(indexAppDef.bottomBarColor).toBe('#F3F4F6');
    expect(componentAppDef.iconAsset).toBe(indexAppDef.iconAsset);
    expect(componentAppDef.themeColor).toBe(indexAppDef.themeColor);
  });

  it('normalizes Level 1 ride-hailing trips with service types, cancelled status, and date groups', () => {
    const level01 = loadCase('case_01');
    const data = readAppData(level01.appsData['ride-hailing']);
    expect(data.trips.length).toBeGreaterThanOrEqual(20);

    const cancelled = data.trips.find((trip) => trip.id === 'trip_002');
    expect(cancelled?.status).toBe('cancelled');

    const express = data.trips.find((trip) => trip.id === 'trip_001');
    expect(express?.serviceKind).toBe('express');
    expect(express?.serviceLabel).toBe('GrapExpress');
    expect(express?.dateLabel).toBe('14 thg 10 2026');
    expect(express?.displayTime).toBe('08:20');

    const grouped = groupTripsByDate(data.trips);
    expect(grouped.length).toBeGreaterThan(5);
    expect(grouped[0].label).toBe('14 thg 10 2026');
  });

  it('supports extended schema activities payload alongside legacy trips payload', () => {
    const data = readAppData({
      unreadBadge: 2,
      activities: [
        {
          activityId: 'act_01',
          serviceType: 'ride',
          vehicleType: 'GrapCar 4 chỗ',
          status: 'completed',
          timestamp: '15/10/2026 23:45',
          totalFare: 85000,
          pickupLocation: 'Keangnam Landmark 72',
          dropoffLocation: 'Khách sạn Sao Mai',
          driverName: 'Nguyễn Văn Tài',
          licensePlate: '29A-881.20',
          distance: '4.8 km',
          driverNote: 'Đỗ ở cổng phụ',
          clueRefId: 'CLUE-GRAP-01',
        },
      ],
    });

    expect(data.unreadBadge).toBe(2);
    expect(data.trips).toHaveLength(1);
    expect(data.trips[0]).toMatchObject({
      id: 'act_01',
      serviceKind: 'car',
      serviceLabel: 'GrapCar 4 chỗ',
      status: 'completed',
      cost: '85.000đ',
      pickup: 'Keangnam Landmark 72',
      dropoff: 'Khách sạn Sao Mai',
      driver: 'Nguyễn Văn Tài',
      vehiclePlate: '29A-881.20',
      distance: '4.8 km',
      driverNote: 'Đỗ ở cổng phụ',
      clueRefId: 'CLUE-GRAP-01',
    });
  });

  it('filters trips by category and Vietnamese accent-insensitive search query', () => {
    const level01 = loadCase('case_01');
    const trips = readAppData(level01.appsData['ride-hailing']).trips;

    expect(filterTrips(trips, 'cancelled').every((trip) => trip.status === 'cancelled')).toBe(true);
    expect(filterTrips(trips, 'express').every((trip) => trip.serviceKind === 'express')).toBe(true);
    expect(filterTrips(trips, 'ride').every((trip) => trip.serviceKind !== 'express')).toBe(true);

    const searchMatches = filterTrips(trips, 'all', 'san bong');
    expect(searchMatches.some((trip) => trip.id === 'trip_008')).toBe(true);
  });

  it('preserves recordId and clueRefId in buildTripEvidenceItem and includes route details', () => {
    const data = readAppData({
      trips: [
        {
          id: 'trip_clue_1',
          time: '15/10/2026 23:45',
          cost: '85.000đ',
          pickup: 'Keangnam',
          dropoff: '45 Nguyễn Khang',
          driver: 'Tài xế Test',
          routeEvidenceNote: 'Đón lúc 23:30 sau khi báo đang tăng ca tại công ty',
          clueRefId: 'CLUE-GRAP-01',
        },
      ],
    });
    const evidence = buildTripEvidenceItem(data.trips[0], 'case_01');
    expect(evidence.source?.caseId).toBe('case_01');
    expect(evidence.source?.recordId).toBe('trip_clue_1');
    expect(evidence.source?.clueRefId).toBe('CLUE-GRAP-01');
    expect(evidence.snippet).toContain('45 Nguyễn Khang');
    expect(evidence.snippet).toContain('Tuyến đường:');
    expect(evidence.snippet).toContain('Đón lúc 23:30 sau khi báo đang tăng ca tại công ty');
  });
});

describe('Cau Giay District map graph & route solver', () => {
  it('forms a single connected street network across Cau Giay nodes', () => {
    const nodeIds = new Set(CAU_GIAY_NODES.map((n) => n.id));
    expect(CAU_GIAY_NODES.length).toBeGreaterThanOrEqual(45);

    for (const edge of CAU_GIAY_EDGES) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
    }

    const startId = 'an_binh';
    for (const node of CAU_GIAY_NODES) {
      const path = findShortestStreetPath(startId, node.id);
      expect(path.nodeIds[0]).toBe(startId);
      expect(path.nodeIds[path.nodeIds.length - 1]).toBe(node.id);
      expect(path.points.length).toBeGreaterThanOrEqual(1);
    }

    // Indochina Plaza · 241 Xuân Thủy sits on the Xuan Thuy corridor
    expect(nodeIds.has('iph_241')).toBe(true);
    const iphPath = findShortestStreetPath('dt_minhan', 'iph_241');
    expect(iphPath.nodeIds[0]).toBe('dt_minhan');
    expect(iphPath.nodeIds[iphPath.nodeIds.length - 1]).toBe('iph_241');
  });

  it('resolves distinct Cau Giay street routes for all Level 1 and default trips', () => {
    const level01 = loadCase('case_01');
    const trips = readAppData(level01.appsData['ride-hailing']).trips;
    expect(trips.length).toBeGreaterThanOrEqual(20);

    for (const trip of trips) {
      expect(trip.route.stops).toHaveLength(2);
      expect(trip.route.stops[0].nodeId).not.toBe(trip.route.stops[1].nodeId);
      expect(trip.route.primaryLeg.points.length).toBeGreaterThanOrEqual(2);
      expect(trip.route.totalDistanceKm).toBeGreaterThanOrEqual(0.4);
      expect(trip.route.totalDurationMinutes).toBeGreaterThanOrEqual(2);
      expect(trip.route.streetSummary.length).toBeGreaterThan(0);
    }
  });

  it('supports multi-leg approach routes, intermediate waypoints, and stop evidence for Level 2 clues', () => {
    const data = readAppData({
      activities: [
        {
          activityId: 'act_l2_route',
          serviceType: 'ride',
          vehicleType: 'GrapCar 4 chỗ',
          status: 'completed',
          timestamp: '16/10/2026 22:15',
          totalFare: 72000,
          pickupNodeId: 'dt_minhan',
          pickupLocation: 'Tòa Minh An - 28 Duy Tân',
          approachNodeId: 'xt_165',
          waypoints: [{ nodeId: 'com_nieu', label: 'Cơm Niêu Phố Cổ' }],
          dropoffNodeId: 'nk_45',
          dropoffLocation: 'Khách sạn Sao Mai - 45 Nguyễn Khang',
          routeEvidenceNote: 'Ghé đón thêm người tại Cơm Niêu trước khi tới 45 Nguyễn Khang',
          clueRefId: 'CLUE-GRAP-04',
        },
      ],
    });

    const trip = data.trips[0];
    expect(trip.route.approachLeg).toBeDefined();
    expect(trip.route.approachLeg?.kind).toBe('approach');
    expect(trip.route.stops.map((s) => s.order)).toEqual([1, 2, 3]);
    expect(trip.route.stops[1].kind).toBe('waypoint');
    expect(trip.route.stops[2].label).toContain('Khách sạn Sao Mai');

    const stopEvidence = buildRouteStopEvidenceItem(trip, 2, 'case_02');
    expect(stopEvidence.source?.caseId).toBe('case_02');
    expect(stopEvidence.source?.clueRefId).toBe('CLUE-GRAP-04');
    expect(stopEvidence.snippet).toContain('45 Nguyễn Khang');
    expect(stopEvidence.snippet).toContain('Ghé đón thêm người');
  });
});

describe('Grap (ride-hailing) UI compliance & screen rendering', () => {
  it('renders Home screen matching cleaned GreenSM reference without food, ads, Giap Bat, or gold trophy', () => {
    const level01 = loadCase('case_01');
    const html = renderToStaticMarkup(
      createElement(RideHailingApp, {
        caseData: {
          caseId: level01.caseId,
          husband: husbandFixture,
          levelNumber: 1,
          suspectPool: [],
          lockChallenges: [],
          appsData: level01.appsData,
        },
        onReturnHome: vi.fn(),
        onTagSuspect: vi.fn(),
        unlockedChallenges: new Set<string>(),
      }),
    );

    expect(html).toContain('Bạn muốn đi đâu?');
    expect(html).toContain('Đặt xe');
    expect(html).toContain('Dịch vụ khác');
    expect(html).toContain('Xem tất cả');
    expect(html).toContain('Chuyến đi gần đây');
    expect(html).toContain('Xem lịch sử');
    for (const service of OTHER_SERVICES) {
      expect(html).toContain(service.label);
    }

    // Floating 4-tab bottom nav without gold trophy button
    expect(html).toContain('Trang chủ');
    expect(html).toContain('Hoạt động');
    expect(html).toContain('Thông báo');
    expect(html).toContain('Tài khoản');

    // Removed clutter must never appear
    expect(html).not.toContain('Đặt đồ ăn');
    expect(html).not.toContain('Đặt món ăn');
    expect(html).not.toContain('ăn gì');
    expect(html).not.toContain('Bến Xe Giáp Bát');
    expect(html).not.toContain('Bến xe Giáp Bát');
    expect(html).not.toContain('VinFast');
    expect(html).not.toContain('-25%');
    expect(html).not.toContain('Nhấn giữ');
    expect(html).not.toContain('font-mono');
  });

  it('wires click handlers on all 8 other-services tiles and Đặt xe hero to unavailable toast callback', () => {
    const level01 = loadCase('case_01');
    const trips = readAppData(level01.appsData['ride-hailing']).trips;
    const onUnavailable = vi.fn();

    const tree = RideHomeView({
      caseId: 'case_01',
      recentTrips: trips,
      onOpenSearch: vi.fn(),
      onOpenActivity: vi.fn(),
      onOpenTrip: vi.fn(),
      onTriggerEvidence: vi.fn(),
      onUnavailableFeature: onUnavailable,
    }) as ReactElement;

    const html = renderToStaticMarkup(tree);
    expect(html).toContain('Dịch vụ khác');

    const clickButtons = (node: unknown) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(clickButtons);
        return;
      }
      const el = node as { type?: unknown; props?: Record<string, unknown> };
      if (el.type === 'button' && typeof el.props?.onClick === 'function') {
        (el.props.onClick as () => void)();
      }
      if (el.props?.children) clickButtons(el.props.children);
    };

    clickButtons(tree);
    expect(onUnavailable).toHaveBeenCalledTimes(10);
    expect(onUnavailable).toHaveBeenCalledWith('Đặt xe');
    expect(onUnavailable).toHaveBeenCalledWith('Xem tất cả dịch vụ');
    for (const service of OTHER_SERVICES) {
      expect(onUnavailable).toHaveBeenCalledWith(service.label);
    }
  });

  it('renders Activity view without Đồ ăn tab and shows clean empty state when no trips match', () => {
    const level01 = loadCase('case_01');
    const trips = readAppData(level01.appsData['ride-hailing']).trips;

    const activityHtml = renderToStaticMarkup(
      createElement(RideActivityView, {
        caseId: 'case_01',
        trips,
        filter: 'all',
        searchOpen: false,
        searchQuery: '',
        onFilterChange: vi.fn(),
        onToggleSearch: vi.fn(),
        onSearchQueryChange: vi.fn(),
        onOpenTrip: vi.fn(),
        onTriggerEvidence: vi.fn(),
        onUnavailableFeature: vi.fn(),
      }),
    );

    expect(activityHtml).toContain('Hoạt động');
    expect(activityHtml).toContain('Tất cả');
    expect(activityHtml).toContain('Di chuyển');
    expect(activityHtml).toContain('Giao hàng');
    expect(activityHtml).toContain('Đã hủy');
    expect(activityHtml).toContain('Hoàn thành');
    expect(activityHtml).toContain('Đặt lại');
    expect(activityHtml).toContain('14 thg 10 2026');
    expect(activityHtml).not.toContain('Đồ ăn');
    expect(activityHtml).not.toContain('Nhấn giữ');

    const emptyHtml = renderToStaticMarkup(
      createElement(RideActivityView, {
        caseId: 'case_01',
        trips: [],
        filter: 'express',
        searchOpen: false,
        searchQuery: '',
        onFilterChange: vi.fn(),
        onToggleSearch: vi.fn(),
        onSearchQueryChange: vi.fn(),
        onOpenTrip: vi.fn(),
        onTriggerEvidence: vi.fn(),
        onUnavailableFeature: vi.fn(),
      }),
    );
    expect(emptyHtml).toContain('Chưa có hoạt động nào trong danh mục này');
  });

  it('renders RideCauGiayMap and RideTripDetailView with Cau Giay streets, route pills, markers, and evidence targets', () => {
    const data = readAppData({
      activities: [
        {
          activityId: 'trip_map_1',
          serviceType: 'ride',
          vehicleType: 'GrapCar 4 chỗ',
          status: 'completed',
          timestamp: '15/10/2026 23:45',
          totalFare: 85000,
          pickupLocation: 'Keangnam Landmark 72',
          dropoffLocation: '45 Nguyễn Khang',
          approachNodeId: 'dt_minhan',
          driverName: 'Nguyễn Văn Tài',
          licensePlate: '29A-881.20',
          driverNote: 'Đón ở cổng phụ',
          routeEvidenceNote: 'Đưa đón muộn tại 45 Nguyễn Khang',
          clueRefId: 'CLUE-GRAP-01',
        },
      ],
    });
    const trip = data.trips[0];

    const mapHtml = renderToStaticMarkup(
      createElement(RideCauGiayMap, {
        trip,
        caseId: 'case_02',
        onBack: vi.fn(),
        onTriggerEvidence: vi.fn(),
      }),
    );

    expect(mapHtml).toContain('data-cau-giay-map="true"');
    expect(mapHtml).toContain('Quận Cầu Giấy, Hà Nội');
    expect(mapHtml).toContain('QUẬN CẦU GIẤY');
    expect(mapHtml).toContain('Duy Tân');
    expect(mapHtml).toContain('Trung Kính');
    expect(mapHtml).toContain('Nguyễn Khang');
    expect(mapHtml).toContain('Xuân Thủy');
    expect(mapHtml).toContain('Phạm Hùng');
    expect(mapHtml).toContain('Công viên Cầu Giấy');
    expect(mapHtml).toContain('Keangnam Landmark 72');
    expect(mapHtml).toContain('45 Nguyễn Khang');
    expect(mapHtml).toContain('data-route-eta-pill="true"');
    expect(mapHtml).toContain('phút');
    expect(mapHtml).toContain('km');
    expect(mapHtml).toContain('data-evidence-target="true"');
    expect(mapHtml).toContain('min-h-[44px]');
    expect(mapHtml).not.toContain('font-mono');
    expect(mapHtml).not.toMatch(/text-\[\d+px\]/);

    const detailHtml = renderToStaticMarkup(
      createElement(RideTripDetailView, {
        trip,
        caseId: 'case_02',
        onBack: vi.fn(),
        onRebook: vi.fn(),
        onTriggerEvidence: vi.fn(),
      }),
    );

    expect(detailHtml).toContain('Chi tiết chuyến đi');
    expect(detailHtml).toContain('Tuyến đường di chuyển');
    expect(detailHtml).toContain('Lộ trình qua các tuyến phố');
    expect(detailHtml).toContain('29A-881.20');
    expect(detailHtml).toContain('Đón ở cổng phụ');
    expect(detailHtml).toContain('Đưa đón muộn tại 45 Nguyễn Khang');
    expect(detailHtml).toContain('Đặt lại chuyến này');
    expect(detailHtml).toContain('data-evidence-target="true"');
  });

  it('renders RideDetailSheet with StoryEvidenceTarget and full receipt fields', () => {
    const data = readAppData({
      trips: [
        {
          id: 'trip_detail_1',
          time: '15/10/2026 23:45',
          cost: '85.000đ',
          pickup: 'Keangnam Landmark 72',
          dropoff: '45 Nguyễn Khang',
          driver: 'Nguyễn Văn Tài',
          vehicleType: 'GrapCar 4 chỗ',
          licensePlate: '29A-881.20',
          driverNote: 'Đón ở cổng phụ',
        },
      ],
    });
    const detail = createElement(RideDetailSheet, {
      trip: data.trips[0],
      caseId: 'case_01',
      evidenceOpen: false,
      onClose: vi.fn(),
      onRebook: vi.fn(),
      onTriggerEvidence: vi.fn(),
    });
    const html = renderToStaticMarkup(detail);
    expect(html).toContain('Chi tiết chuyến đi');
    expect(html).toContain('Keangnam Landmark 72');
    expect(html).toContain('45 Nguyễn Khang');
    expect(html).toContain('29A-881.20');
    expect(html).toContain('Đón ở cổng phụ');
    expect(html).toContain('data-evidence-target="true"');
    expect(StoryEvidenceTarget).toBeDefined();
  });

  it('renders Notifications, Account (using caseData.husband), and 4-tab floating BottomNav', () => {
    const level01 = loadCase('case_01');
    const data = readAppData(level01.appsData['ride-hailing']);

    const notifHtml = renderToStaticMarkup(
      createElement(RideNotificationsView, {
        caseId: 'case_01',
        notifications: data.notifications,
        trips: data.trips,
        onOpenTrip: vi.fn(),
        onTriggerEvidence: vi.fn(),
      }),
    );
    expect(notifHtml).toContain('Thông báo');
    expect(notifHtml).toContain('Hoàn thành');

    const accountHtml = renderToStaticMarkup(
      createElement(RideAccountView, {
        husband: husbandFixture,
        tripCount: data.trips.length,
        onUnavailableFeature: vi.fn(),
      }),
    );
    expect(accountHtml).toContain(husbandFixture.fullName);
    expect(accountHtml).toContain('Phương thức thanh toán');

    const navHtml = renderToStaticMarkup(
      createElement(RideBottomNav, {
        activeTab: 'activity',
        onSelectTab: vi.fn(),
        unreadCount: 1,
      }),
    );
    expect(navHtml).toContain('aria-label="Điều hướng Grap"');
    expect(navHtml).toContain('aria-current="page"');
    expect(navHtml).toContain('1 thông báo mới');
  });
});
