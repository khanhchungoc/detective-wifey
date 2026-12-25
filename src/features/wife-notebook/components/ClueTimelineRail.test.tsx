import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ClueTimelineRail,
  isLongTimelineEntry,
  parseNodeToTimelineEntries,
  type TimelineEntryItem,
} from './ClueTimelineRail';
import {
  buildRideRouteLookup,
  stripTrailingAddressParens,
} from '../../../shared/map/tripRouteResolver';
import { EvidenceContextModal } from './EvidenceContextModal';
import type { PlacedNode } from '../types';

const LONG_RIDE_TEXT = [
  'Dịch vụ: GrapCar - 4 chỗ',
  'Điểm đón: Technosoft - 28 Duy Tân (Tòa Minh An, 28 Duy Tân, Cầu Giấy)',
  'Điểm đến: Indochina Plaza - 241 Xuân Thủy (Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy)',
  'Tuyến đường: Dịch Vọng Hậu -> Xuân Thủy',
  'Lộ trình: 5 phút · 1.1 km',
  'Chi tiết: Nguyễn Văn Hải • 29A-819.50',
  'Cước phí: 42000',
  'Ghi chú: Đỗ sảnh tháp Đông Indochina Plaza 241 Xuân Thủy giúp mình nhé bác tài.',
].join('\n');

it.each([false, true])('shows item delete buttons only for multiple entries (selected: %s)', isSelected => {
  const entries: TimelineEntryItem[] = [
    { id: 'first', timestampText: '15/10', direction: 'incoming', content: 'First clue' },
    { id: 'second', timestampText: '16/10', direction: 'outgoing', content: 'Second clue' },
  ];
  const render = (items: TimelineEntryItem[]) => renderToStaticMarkup(
    <ClueTimelineRail entries={items} isSelected={isSelected} onDeleteItem={vi.fn()} />,
  );

  expect(render(entries).match(/<button /g)).toHaveLength(2);
  expect(render(entries.slice(0, 1))).not.toContain('<button ');
  expect(render(entries.slice(0, 1))).toContain('First clue');
  expect(render([])).toBe('');
});

it('detects long multi-line entries and keeps short clues untruncated', () => {
  expect(isLongTimelineEntry('Em đang đợi ở sảnh.')).toBe(false);
  expect(isLongTimelineEntry('Anh xem giúp em bản xuất bị lệch chữ ở trang cuối với.')).toBe(false);
  expect(isLongTimelineEntry(LONG_RIDE_TEXT)).toBe(true);

  const entries: TimelineEntryItem[] = [
    { id: 'short', timestampText: '30/10 · 18:00', direction: 'incoming', content: 'Em đang đợi.' },
    { id: 'long', timestampText: '30/10 · 19:00', direction: 'incoming', content: LONG_RIDE_TEXT },
  ];

  const html = renderToStaticMarkup(
    <ClueTimelineRail
      entries={entries}
      truncateLongEntries
      onInspectEntry={vi.fn()}
    />,
  );

  expect(html.match(/line-clamp-3/g)).toHaveLength(1);
  expect(html.match(/\.\.\. Xem thêm/g)).toHaveLength(1);
});

it('renders full untruncated evidence context in EvidenceContextModal', () => {
  const node: PlacedNode = {
    nodeId: 'node_note_1',
    type: 'record_clue',
    label: 'Ghi chú lịch trình chi tiết',
    sourceAppId: 'personal-notes',
    recordRefId: 'note_01',
    x: 120,
    y: 120,
    messages: [
      { recordId: 'note_01', text: LONG_RIDE_TEXT, eventDate: '30/10', eventTime: '19:00' },
    ],
  };

  const html = renderToStaticMarkup(
    <EvidenceContextModal
      node={node}
      highlightedEntryId="note_01"
      onClose={vi.fn()}
    />,
  );

  expect(html).toContain('role="dialog"');
  expect(html).toContain('Ghi chú lịch trình chi tiết');
  expect(html).toContain('Đỗ sảnh tháp Đông Indochina Plaza 241 Xuân Thủy giúp mình nhé bác tài.');
  expect(html).not.toContain('Đi tới nguồn');
  expect(html).not.toContain('>Đóng<');
  expect(html).not.toContain('bg-amber-200');
  expect(html).toContain('aria-label="Đóng"');
  expect(html).not.toContain('line-clamp-3');
  expect(html).not.toContain('... Xem thêm');
});

it('renders compact inline media attachment in rail and full uncropped video/image in EvidenceContextModal', () => {
  const videoNode: PlacedNode = {
    nodeId: 'node_zola_video',
    type: 'record_clue',
    label: 'Vợ',
    sourceAppId: 'internet-messaging',
    conversationId: 'thread_l2_wife',
    recordRefId: 'msg_l2_wife_video',
    x: 100,
    y: 100,
    messages: [
      {
        recordId: 'msg_l2_wife_video',
        text: 'Anh đang ngồi OT đêm một mình tại công ty.',
        eventTime: '30/10 21:25',
        direction: 'outgoing',
        imageSrc: '/thumb.webp',
        isVideo: true,
        videoDuration: '0:12',
        videoUrl: '/clip.mp4',
      },
    ],
  };

  const modalWithVideoHtml = renderToStaticMarkup(
    <EvidenceContextModal
      node={videoNode}
      highlightedEntryId="msg_l2_wife_video"
      onClose={vi.fn()}
    />,
  );
  expect(modalWithVideoHtml).toContain('src="/thumb.webp"');
  expect(modalWithVideoHtml).toContain('object-contain');
  expect(modalWithVideoHtml).toContain('Video · 0:12');
  expect(modalWithVideoHtml).toContain('aria-label="Phát video: Anh đang ngồi OT đêm một mình tại công ty."');
  expect(modalWithVideoHtml).toContain('Anh đang ngồi OT đêm một mình tại công ty.');

  const purePhotoNode: PlacedNode = {
    nodeId: 'node_photo_only',
    type: 'record_clue',
    label: 'IMG_9812.MOV',
    subtitle: '30/10/2026 18:12 • Văn phòng Technosoft - 28 Duy Tân',
    sourceAppId: 'photos',
    recordRefId: 'video_office_ot',
    imageSrc: '/office.webp',
    isVideo: true,
    videoDuration: '0:12',
    x: 100,
    y: 100,
  };

  const modalPhotoOnlyHtml = renderToStaticMarkup(
    <EvidenceContextModal
      node={purePhotoNode}
      onClose={vi.fn()}
    />,
  );
  expect(modalPhotoOnlyHtml).toContain('data-modal-media="node_photo_only"');
  expect(modalPhotoOnlyHtml).toContain('object-contain');
  expect(modalPhotoOnlyHtml).toContain('Video · 0:12');
  expect(modalPhotoOnlyHtml).toContain('Văn phòng Technosoft - 28 Duy Tân');
  expect(modalPhotoOnlyHtml).not.toContain('Không có nội dung chi tiết bổ sung');
});

it('renders embedded A -> B Cau Giay route maps and 1-line pickup/dropoff rows for ride-hailing notes', () => {
  const level2RideData = {
    trips: [
      {
        id: 'trip_l2_02',
        vehicleType: 'GrapCar - 4 chỗ',
        status: 'completed',
        time: '30/10/2026 22:55',
        pickup: 'Indochina Plaza · 241 Xuân Thủy',
        pickupNodeId: 'iph_241',
        pickupAddress: 'Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy',
        dropoff: 'Chung cư An Bình',
        dropoffNodeId: 'an_binh',
        dropoffAddress: '18 ngõ 68 Trung Kính, Cầu Giấy',
        cost: 54000,
        driver: 'Trần Minh Quân • 30H-642.19',
        driverNote: 'Đón sảnh tháp Đông Indochina Plaza 241 Xuân Thủy, về thẳng sảnh CT2 An Bình (tới nơi lúc 23:10).',
      },
      {
        id: 'trip_l2_01',
        vehicleType: 'GrapCar - 4 chỗ',
        status: 'completed',
        time: '30/10/2026 19:00',
        pickup: 'Technosoft · 28 Duy Tân',
        pickupNodeId: 'dt_minhan',
        pickupAddress: 'Tòa Minh An, 28 Duy Tân, Cầu Giấy',
        dropoff: 'Indochina Plaza · 241 Xuân Thủy',
        dropoffNodeId: 'iph_241',
        dropoffAddress: 'Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy',
        cost: 42000,
        driver: 'Nguyễn Văn Hải • 29A-819.50',
        driverNote: 'Đỗ sảnh tháp Đông Indochina Plaza 241 Xuân Thủy giúp mình nhé bác tài.',
      },
    ],
  };

  const rideRouteLookup = buildRideRouteLookup(level2RideData);
  expect(rideRouteLookup.size).toBe(2);
  expect(stripTrailingAddressParens('Indochina Plaza · 241 Xuân Thủy (Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy)')).toBe(
    'Indochina Plaza · 241 Xuân Thủy',
  );

  const rideNode: PlacedNode = {
    nodeId: 'node_l2_grap_trip',
    type: 'record_clue',
    label: 'GrapCar - 4 chỗ: Indochina Plaza · 241 Xuân Thủy -> Chung cư An Bình',
    sourceAppId: 'ride-hailing',
    recordRefId: 'trip_l2_02',
    x: 120,
    y: 120,
    messages: [
      {
        recordId: 'trip_l2_02',
        text: [
          'Dịch vụ: GrapCar - 4 chỗ',
          'Điểm đón: Indochina Plaza · 241 Xuân Thủy (Indochina Plaza Hanoi (IPH), 241 Xuân Thủy, Cầu Giấy)',
          'Điểm đến: Chung cư An Bình (18 ngõ 68 Trung Kính, Cầu Giấy)',
          'Tuyến đường: Xuân Thủy -> Dịch Vọng Hậu -> Trần Thái Tông -> Thành Thái -> Trung Kính -> Ngõ 68 Trung Kính',
          'Lộ trình: 12 phút · 3.4 km',
          'Chi tiết: Trần Minh Quân • 30H-642.19',
          'Cước phí: 54000',
          'Ghi chú: Đón sảnh tháp Đông Indochina Plaza 241 Xuân Thủy, về thẳng sảnh CT2 An Bình (tới nơi lúc 23:10).',
        ].join('\n'),
        eventDate: '30/10',
        eventTime: '22:55',
      },
      {
        recordId: 'trip_l2_01',
        text: LONG_RIDE_TEXT,
        eventDate: '30/10',
        eventTime: '19:00',
      },
    ],
  };

  const modalHtml = renderToStaticMarkup(
    <EvidenceContextModal
      node={rideNode}
      highlightedEntryId="trip_l2_02"
      rideRouteLookup={rideRouteLookup}
      onClose={vi.fn()}
    />,
  );

  expect(modalHtml.match(/data-cau-giay-route-preview="true"/g)).toHaveLength(2);
  expect(modalHtml.match(/data-relaxed-ride-map="/g)).toHaveLength(2);
  expect(modalHtml).toContain('<path ');
  expect(modalHtml).toContain('Điểm đón:');
  expect(modalHtml).toContain('Điểm đến:');
  // Pickup and dropoff wrap; a place name is never cut off.
  expect(modalHtml).not.toContain('truncate');
  expect(modalHtml).toContain('Indochina Plaza · 241 Xuân Thủy');
  expect(modalHtml).toContain('Chung cư An Bình');
  expect(modalHtml).toContain('Technosoft · 28 Duy Tân');
  expect(modalHtml).not.toContain('Tuyến đường:');
  expect(modalHtml).not.toContain('Chi tiết:');
  expect(modalHtml).not.toContain('Cước phí:');
  expect(modalHtml).not.toContain('Ghi chú:');

  const compactEntries = parseNodeToTimelineEntries(rideNode, rideRouteLookup);
  const compactHtml = renderToStaticMarkup(
    <ClueTimelineRail
      entries={compactEntries}
      truncateLongEntries
      onInspectEntry={vi.fn()}
    />,
  );

  expect(compactHtml.match(/data-inline-ride-map="/g)).toHaveLength(2);
  expect(compactHtml).not.toContain('... Xem thêm');
});
