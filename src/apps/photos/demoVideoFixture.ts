/**
 * Verification and Storybook fixture for the Level 2 interactive video forensics scenario:
 * 12-second realistic office clip (H.264/AAC MP4) exported at 21:24, briefly panning past
 * a secondary monitor lockscreen showing 18:12 (Wed 28 Oct) around the 0:08 mark.
 * Kept isolated from case_00 and case_01 production payloads.
 */
export const DEMO_OFFICE_VIDEO_RAW = {
  id: 'video_office_server_demo',
  photoId: 'video_office_server_demo',
  title: 'Trực server tối muộn',
  caption: 'Trực server tối muộn tại văn phòng',
  description: 'Clip dài 12 giây quay bàn làm việc và tủ server văn phòng trong tối cuối tháng 10.',
  date: '28/10/2026',
  timestamp: '28/10/2026 21:24',
  locationTag: 'Văn phòng Technosoft - 28 Duy Tân',
  clueRefId: 'CLUE-PHOT-VIDEO-OFFICE',
  isHiddenAlbum: false,
  isVideo: true,
  duration: '0:12',
  durationSec: 12,
  videoAssetKey: 'demo_office_clip',
  frames: [
    {
      id: 'desk_00',
      atSec: 0,
      assetKey: 'demo_office_thumb',
      caption: 'Khung hình 0:00 - Bàn làm việc văn phòng tối muộn, cửa sổ nhìn ra ngoài trời tối.',
    },
    {
      id: 'monitor_08',
      atSec: 8,
      assetKey: 'demo_office_08',
      caption: 'Khung hình 0:08 - Màn hình chờ monitor phụ hiển thị đồng hồ 18:12 (Wed 28 Oct).',
      clueRefId: 'CLUE-PHOT-VIDEO-08',
    },
    {
      id: 'corridor_09',
      atSec: 9,
      assetKey: 'demo_office_thumb',
      caption: 'Khung hình 0:09 - Camera lia qua khỏi bàn làm việc về phía hành lang tối.',
    },
  ],
  subtitles: [
    {
      startSec: 0.5,
      endSec: 5.5,
      text: 'Vợ ơi, anh vẫn đang ngồi trực server một mình ở công ty đây.',
    },
    {
      startSec: 6.0,
      endSec: 11.5,
      text: 'Ngoài trời tối om rồi mà chưa xong, em cứ ngủ trước đi nhé.',
    },
  ],
  exif: {
    device: 'Apple iPhone 15 Pro',
    format: 'MOV',
    lens: 'Video 1080p - 30 fps',
    resolution: '1080 × 1920 • 12s • 8,4 MB',
    fileSize: '8,4 MB',
    iso: 800,
    focalLength: 24,
    ev: 0,
    aperture: 'ƒ1,78',
    shutterSpeed: '1/30 s',
    locationName: 'Văn phòng Technosoft - 28 Duy Tân',
    streetLabels: ['P. Dịch Vọng Hậu', 'DUY TÂN', 'PHẠM HÙNG'],
    filename: 'IMG_9812.MOV',
  },
} as const;

export const DEMO_OFFICE_PHOTOS_DATA = {
  hiddenAlbumLocked: false,
  photos: [DEMO_OFFICE_VIDEO_RAW],
} as const;
