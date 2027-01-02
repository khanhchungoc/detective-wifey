import { optionalNumber, record, records, text, textFields } from '../../shared/data/read';
import type { UniversalEvidenceItem } from '../../shared/contracts/evidence';
import { chatImage, chatMediaEvidence, chatVideo, chatVideoThumb } from '../../shared/content/chatMedia';
import type {
  NormalizedPhotosState,
  PhotoAlbum,
  PhotoExif,
  PhotoItem,
  PhotoVideoFrame,
  PhotoVideoSubtitle,
} from './types';
import photosAnniversary from './assets/photos-anniversary.webp';
import photosDinnerClaypot from './assets/photos-dinner-claypot.webp';
import photosLevel0Cafe from './assets/photos-level0-cafe.webp';
import photosLevel0Desk from './assets/photos-level0-desk.webp';
import photosLevel0Lunch from './assets/photos-level0-lunch.webp';
import photosLuxuryWatch from './assets/photos-level2-luxury-watch.webp';
import photosEveryday01 from './assets/photos-everyday-01.webp';
import photosEveryday02 from './assets/photos-everyday-02.webp';
import photosEveryday03 from './assets/photos-everyday-03.webp';
import photosEveryday04 from './assets/photos-everyday-04.webp';
import photosForensic from './assets/photos-forensic.webp';
import photosDaisiesVase from './assets/photos-l2-daisies-vase.webp';
import photosMomBirthday from './assets/photos-l2-mom-birthday-meal.webp';
import photosTeamLeadCake from './assets/photos-l2-team-lead-cake.webp';
import demoOfficeClip from './assets/demo-office-video/office-server-clip.mp4';
import demoOfficeThumb from './assets/demo-office-video/office-thumb.webp';
import demoOfficeFrame08 from './assets/demo-office-video/office-frame-08.webp';

export type PhotoArtwork = Readonly<{
  src: string;
  position: string;
  tileWidth?: number;
  tileHeight?: number;
}>;

type SpriteQuadrant = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

function spriteArtwork(src: string, aspect: '3:4' | '4:3' = '3:4'): Record<SpriteQuadrant, PhotoArtwork> {
  const tileWidth = aspect === '4:3' ? 400 : 300;
  const tileHeight = aspect === '4:3' ? 300 : 400;
  return {
    topLeft: { src, position: '0% 0%', tileWidth, tileHeight },
    topRight: { src, position: '100% 0%', tileWidth, tileHeight },
    bottomLeft: { src, position: '0% 100%', tileWidth, tileHeight },
    bottomRight: { src, position: '100% 100%', tileWidth, tileHeight },
  };
}

const everyday01 = spriteArtwork(photosEveryday01, '4:3');
const everyday02 = spriteArtwork(photosEveryday02, '3:4');
const everyday03 = spriteArtwork(photosEveryday03, '3:4');
const everyday04 = spriteArtwork(photosEveryday04, '4:3');
const anniversary = spriteArtwork(photosAnniversary, '3:4');
const forensic = spriteArtwork(photosForensic, '3:4');

const photoArtworkById: Readonly<Record<string, PhotoArtwork>> = {
  photo_010: everyday01.topLeft,
  photo_009: everyday01.topRight,
  photo_006: everyday02.topLeft,
  photo_004: everyday03.topRight,
  photo_003: everyday03.topLeft,
  photo_002: everyday02.bottomRight,
  photo_016: everyday04.bottomRight,
  photo_015: everyday02.bottomLeft,
  photo_014: everyday03.bottomRight,
  photo_013: everyday03.bottomLeft,
  photo_012: everyday04.topRight,
  photo_l0_004: everyday04.topLeft,
  photo_l0_005: everyday02.topRight,
  photo_l0_006: everyday01.bottomRight,
  photo_l3_coffee: everyday02.bottomLeft,
  photo_l3_balcony: everyday04.bottomRight,
  p1: anniversary.topLeft,
  p2: anniversary.topRight,
  photo_017: everyday01.topLeft,
  photo_018: everyday01.topRight,
  photo_019: everyday02.topLeft,
  photo_020: everyday02.topRight,
  photo_021: anniversary.topLeft,
  photo_022: anniversary.topRight,
};

const photoArtworkByClue: Readonly<Record<string, PhotoArtwork>> = {
  'CLUE-PHOT-01': forensic.bottomLeft,
  'CLUE-PHOT-02': forensic.topLeft,
  'CLUE-PHOT-03': forensic.topRight,
  'CLUE-PHOT-04': forensic.bottomRight,
};

const standalonePhotoUrlById: Readonly<Record<string, string>> = {
  photo_dinner_claypot: photosDinnerClaypot,
  photo_l0_001: photosLevel0Cafe,
  photo_l0_002: photosLevel0Desk,
  photo_l0_003: photosLevel0Lunch,
  photo_l3_desk: photosLevel0Desk,
  photo_l3_watch_purchase: photosLuxuryWatch,
  photo_l2_cake: photosTeamLeadCake,
  photo_l2_mom_birthday: photosMomBirthday,
  photo_l2_daisies: photosDaisiesVase,
};

const standalonePhotoUrlByClue: Readonly<Record<string, string>> = {
  'CLUE-PHOT-05': photosDinnerClaypot,
  'CLUE-PHOT-WATCH-L3': photosLuxuryWatch,
};

const videoFrameUrlByKey: Readonly<Record<string, string>> = {
  demo_office_thumb: demoOfficeThumb,
  demo_office_08: demoOfficeFrame08,
};

const videoUrlByKey: Readonly<Record<string, string>> = {
  demo_office_clip: demoOfficeClip,
};

export function parseVideoDurationSec(duration?: string, explicitSec?: number): number | undefined {
  if (typeof explicitSec === 'number' && Number.isFinite(explicitSec) && explicitSec > 0) {
    return explicitSec;
  }
  if (!duration) return undefined;
  const parts = duration.trim().split(':').map((part) => Number(part));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined;
  if (parts.length === 2) {
    const total = parts[0] * 60 + parts[1];
    return total > 0 ? total : undefined;
  }
  if (parts.length === 3) {
    const total = parts[0] * 3600 + parts[1] * 60 + parts[2];
    return total > 0 ? total : undefined;
  }
  return undefined;
}

export function formatVideoTime(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function resolveVideoFrameAtTime(
  photo: Pick<PhotoItem, 'frames'>,
  timeSec: number,
): PhotoVideoFrame | undefined {
  const frames = photo.frames;
  if (!frames || frames.length === 0) return undefined;
  const safeTime = Number.isFinite(timeSec) ? Math.max(0, timeSec) : 0;
  let current = frames[0];
  for (let i = 0; i < frames.length; i += 1) {
    if (frames[i].atSec <= safeTime + 1e-6) {
      current = frames[i];
    } else {
      break;
    }
  }
  return current;
}

export function resolveVideoSubtitleAtTime(
  photo: Pick<PhotoItem, 'subtitles'>,
  timeSec: number,
): PhotoVideoSubtitle | undefined {
  const subtitles = photo.subtitles;
  if (!subtitles || subtitles.length === 0) return undefined;
  const safeTime = Number.isFinite(timeSec) ? Math.max(0, timeSec) : 0;
  for (let i = 0; i < subtitles.length; i += 1) {
    const sub = subtitles[i];
    if (safeTime >= sub.startSec - 1e-6 && safeTime < sub.endSec) {
      return sub;
    }
  }
  return subtitles.find((sub) => safeTime >= sub.startSec - 1e-6 && safeTime <= sub.endSec + 1e-6);
}

function getStandalonePhotoUrl(photo: Record<string, unknown>): string | undefined {
  return standalonePhotoUrlById[text(photo.id)]
    || standalonePhotoUrlById[text(photo.photoId)]
    || standalonePhotoUrlByClue[text(photo.clueRefId)];
}

function getPhotoArtwork(photo: Record<string, unknown>): PhotoArtwork | undefined {
  if (getStandalonePhotoUrl(photo)) return undefined;
  const clueArtwork = photoArtworkByClue[text(photo.clueRefId)];
  return clueArtwork || photoArtworkById[text(photo.id)] || photoArtworkById[text(photo.photoId)];
}

const CLUE_FORENSIC_SPECS: Readonly<Record<string, Partial<PhotoItem>>> = {
  'CLUE-PHOT-01': {
    isHiddenAlbum: true,
    locationTag: 'Khách sạn La Vela Saigon',
    exif: {
      device: 'Apple iPhone 15 Pro',
      format: 'HEIF',
      lens: 'Camera trước — 23 mm ƒ1,9',
      resolution: '12 MP • 3024 × 4032 • 1,8 MB',
      iso: 400,
      focalLength: 23,
      ev: 0,
      aperture: 'ƒ1,9',
      shutterSpeed: '1/40 s',
      locationName: 'P. Võ Thị Sáu, Quận 3',
      streetLabels: ['NAM KỲ KHỞI NGHĨA', 'LÝ CHÍNH THẮNG', 'TRẦN QUỐC THẢO'],
      filename: 'IMG_9650.HEIC',
    },
  },
  'CLUE-PHOT-02': {
    locationTag: 'Nhà hàng The Deck Saigon - Thảo Điền',
    exif: {
      device: 'Apple iPhone 15 Pro',
      format: 'HEIF',
      lens: 'Camera chính — 24 mm ƒ1,78',
      resolution: '24 MP • 4284 × 5712 • 2,1 MB',
      iso: 500,
      focalLength: 24,
      ev: 0,
      aperture: 'ƒ1,78',
      shutterSpeed: '1/50 s',
      locationName: 'P. Thảo Điền, TP. Thủ Đức',
      streetLabels: ['P. Thảo Điền', 'NGUYỄN VĂN HƯỞNG', 'XA LỘ HÀ NỘI'],
      filename: 'IMG_9422.HEIC',
    },
  },
  'CLUE-PHOT-03': {
    locationTag: 'Hầm xe Landmark 81',
    exif: {
      device: 'Apple iPhone 15 Pro',
      format: 'HEIF',
      lens: 'Camera chính — 24 mm ƒ1,78',
      resolution: '24 MP • 4284 × 5712 • 2,4 MB',
      iso: 320,
      focalLength: 24,
      ev: 0,
      aperture: 'ƒ1,78',
      shutterSpeed: '1/60 s',
      locationName: 'P. 22, Q. Bình Thạnh',
      streetLabels: ['VINHOMES CENTRAL PARK', 'NGUYỄN HỮU CẢNH', 'ĐIỆN BIÊN PHỦ'],
      filename: 'IMG_8819.HEIC',
    },
  },
  'CLUE-PHOT-04': {
    isHiddenAlbum: true,
    locationTag: 'Cửa hàng PNJ Vincom',
    exif: {
      device: 'Apple iPhone 15 Pro',
      format: 'HEIF',
      lens: 'Camera chính — 24 mm ƒ1,78',
      resolution: '24 MP • 4284 × 5712 • 2,2 MB',
      iso: 125,
      focalLength: 24,
      ev: 0,
      aperture: 'ƒ1,78',
      shutterSpeed: '1/120 s',
      locationName: 'P. Bến Nghé, Quận 1',
      streetLabels: ['LÊ THÁNH TÔN', 'ĐỒNG KHỞI', 'LÝ TỰ TRỌNG'],
      filename: 'IMG_9711.HEIC',
    },
  },
  'CLUE-PHOT-05': {
    locationTag: 'Phố Cổ, Hoàn Kiếm, Hà Nội',
    exif: {
      device: 'Apple iPhone 15 Pro',
      format: 'HEIF',
      lens: 'Camera chính - 24 mm ƒ1,78',
      resolution: '24 MP • 4284 × 5712 • 2,3 MB',
      iso: 400,
      focalLength: 24,
      ev: 0,
      aperture: 'ƒ1,78',
      shutterSpeed: '1/50 s',
      locationName: 'Phố Cổ, Hoàn Kiếm, Hà Nội',
      streetLabels: ['P. Hàng Trống', 'HÀNG GAI', 'LƯƠNG VĂN CAN'],
      filename: 'IMG_9518.HEIC',
    },
  },
};

function buildDefaultExif(photo: Record<string, unknown>, id: string, clueRefId?: string): PhotoExif {
  const clueDefaults = clueRefId ? CLUE_FORENSIC_SPECS[clueRefId] : undefined;
  const clueExif = clueDefaults?.exif;
  const rawExif = record(photo.exif);
  const locationTag = text(photo.locationTag) || clueExif?.locationName || 'P. Nghĩa Đô, Cầu Giấy';
  const numericId = id.replace(/\D/g, '') || '9422';

  const defaultStreetLabels = clueExif?.streetLabels && clueExif.streetLabels.length > 0
    ? clueExif.streetLabels
    : ['P. Nghĩa Đô', 'HỒ TÙNG MẬU', 'QL.32'];

  return {
    device: text(rawExif.device) || clueExif?.device || 'Apple iPhone 15 Pro',
    format: text(rawExif.format) || clueExif?.format || 'HEIF',
    lens: text(rawExif.lens) || clueExif?.lens || 'Camera chính — 24 mm ƒ1,78',
    resolution: text(rawExif.resolution) || clueExif?.resolution || '24 MP • 4284 × 5712 • 2,1 MB',
    fileSize: text(rawExif.fileSize) || clueExif?.fileSize || '2,1 MB',
    iso: rawExif.iso !== undefined ? Number(rawExif.iso) : (clueExif?.iso ?? (clueRefId === 'CLUE-PHOT-02' ? 500 : 64)),
    focalLength: rawExif.focalLength !== undefined ? Number(rawExif.focalLength) : (clueExif?.focalLength ?? 24),
    ev: rawExif.ev !== undefined ? Number(rawExif.ev) : (clueExif?.ev ?? 0),
    aperture: text(rawExif.aperture) || clueExif?.aperture || 'ƒ1,78',
    shutterSpeed: text(rawExif.shutterSpeed) || clueExif?.shutterSpeed || (clueRefId === 'CLUE-PHOT-02' ? '1/50 s' : '1/120 s'),
    locationName: text(rawExif.locationName) || locationTag,
    streetLabels: Array.isArray(rawExif.streetLabels) && rawExif.streetLabels.length > 0
      ? rawExif.streetLabels.map(String)
      : defaultStreetLabels,
    filename: text(rawExif.filename) || clueExif?.filename || `IMG_${numericId}.HEIC`,
  };
}

function normalizeVideoFrames(rawPhoto: Record<string, unknown>): PhotoVideoFrame[] | undefined {
  const rawFrames = records(rawPhoto.frames ?? rawPhoto.keyframes);
  if (rawFrames.length === 0) return undefined;

  const frames: PhotoVideoFrame[] = rawFrames
    .map((frame, index): PhotoVideoFrame => {
      const id = text(frame.id) || `frame_${index}`;
      const assetKey = text(frame.assetKey);
      const mappedUrl = assetKey ? videoFrameUrlByKey[assetKey] : undefined;
      const thumbnailUrl = text(frame.thumbnailUrl) || text(frame.imageUrl) || mappedUrl || undefined;
      const highResUrl = text(frame.highResUrl) || text(frame.imageUrl) || mappedUrl || thumbnailUrl;
      const atSecRaw = optionalNumber(frame.atSec) ?? optionalNumber(frame.timeSec) ?? index;
      const atSec = Math.max(0, atSecRaw);
      const artwork = !thumbnailUrl && !highResUrl ? getPhotoArtwork(frame) : undefined;
      return {
        id,
        atSec,
        thumbnailUrl,
        highResUrl,
        artwork,
        caption: text(frame.caption) || text(frame.description) || undefined,
        clueRefId: text(frame.clueRefId) || undefined,
        evidenceRecordId: text(frame.evidenceRecordId) || undefined,
      };
    })
    .sort((a, b) => a.atSec - b.atSec);

  return frames;
}

function normalizeVideoSubtitles(rawPhoto: Record<string, unknown>): PhotoVideoSubtitle[] | undefined {
  const rawSubtitles = records(rawPhoto.subtitles);
  if (rawSubtitles.length === 0) return undefined;

  const normalized: PhotoVideoSubtitle[] = [];
  for (const sub of rawSubtitles) {
    const line = text(sub.text).trim();
    if (!line) continue;
    const startSec = Math.max(0, optionalNumber(sub.startSec) ?? 0);
    const endSec = Math.max(startSec, optionalNumber(sub.endSec) ?? startSec + 2);
    normalized.push({ startSec, endSec, text: line });
  }
  if (normalized.length === 0) return undefined;
  return normalized.sort((a, b) => a.startSec - b.startSec);
}

/** A derived chat record takes its files from the chat message. */
function withChatMedia(photo: Record<string, unknown>): Record<string, unknown> {
  const message = record(record(photo.chat).message);
  if (!photo.chat) return photo;
  const videoUrl = chatVideo(text(message.videoAsset));
  const url = videoUrl ? chatVideoThumb(text(message.videoThumb)) : chatImage(text(message.imageAsset));
  return { ...photo, thumbnailUrl: url, highResUrl: url, videoUrl, duration: message.videoDuration };
}

function normalizeSinglePhoto(raw: Record<string, unknown>, isFromLockedAlbum = false): PhotoItem {
  const photo = withChatMedia(raw);
  const id = text(photo.id) || text(photo.photoId) || 'photo';
  const clueRefId = text(photo.clueRefId) || undefined;
  const clueDefaults = clueRefId ? CLUE_FORENSIC_SPECS[clueRefId] : undefined;
  const date = text(photo.date) || text(photo.timestamp) || '';
  const title = text(photo.title) || text(photo.caption) || 'Ảnh';
  const description = text(photo.description) || title;
  const isHiddenAlbum = photo.isHiddenAlbum === true || isFromLockedAlbum || clueDefaults?.isHiddenAlbum === true;
  const frames = normalizeVideoFrames(photo);
  const subtitles = normalizeVideoSubtitles(photo);
  const videoAssetKey = text(photo.videoAssetKey);
  const videoUrl = text(photo.videoUrl) || (videoAssetKey ? videoUrlByKey[videoAssetKey] : undefined) || undefined;
  const explicitDurationSec = optionalNumber(photo.durationSec);
  const isVideo = photo.isVideo === true
    || Boolean(photo.duration)
    || Boolean(explicitDurationSec)
    || Boolean(frames && frames.length > 0)
    || Boolean(videoUrl);
  const inferredDurationSec = parseVideoDurationSec(text(photo.duration), explicitDurationSec)
    ?? (isVideo ? (frames && frames.length > 0 ? Math.max(1, Math.ceil(frames[frames.length - 1].atSec + 1)) : 13) : undefined);
  const duration = text(photo.duration)
    || (isVideo ? formatVideoTime(inferredDurationSec ?? 13) : undefined);

  const standaloneUrl = getStandalonePhotoUrl(photo);
  const firstFrame = frames?.[0];
  const artwork = getPhotoArtwork(photo) ?? (!standaloneUrl && !text(photo.thumbnailUrl) && !text(photo.highResUrl) ? firstFrame?.artwork : undefined);
  const thumbnailUrl = text(photo.thumbnailUrl) || standaloneUrl || (!artwork ? firstFrame?.thumbnailUrl : undefined);
  const highResUrl = text(photo.highResUrl) || standaloneUrl || (!artwork ? firstFrame?.highResUrl : undefined);

  return {
    id,
    photoId: id,
    title,
    caption: text(photo.caption) || title,
    description,
    date,
    timestamp: text(photo.timestamp) || date,
    suspectName: text(photo.suspectName) || undefined,
    clueRefId,
    artwork,
    thumbnailUrl,
    highResUrl,
    locationTag: text(photo.locationTag) || clueDefaults?.locationTag || undefined,
    isHiddenAlbum,
    isVideo,
    duration,
    durationSec: inferredDurationSec,
    frames,
    subtitles,
    videoUrl,
    exif: buildDefaultExif(photo, id, clueRefId),
    chat: photo.chat as PhotoItem['chat'],
  };
}

export function readPhotosData(value: unknown): NormalizedPhotosState {
  const root = record(value);
  const rawAlbums = records(root.albums);
  const rawPhotos = records(root.photos);

  let albums: PhotoAlbum[] = [];
  const allPhotos: PhotoItem[] = [];

  if (rawAlbums.length > 0) {
    albums = rawAlbums.map((album) => {
      const isLocked = album.isLocked === true;
      const albumPhotos = records(album.photos).map((p) => normalizeSinglePhoto(p, isLocked));
      allPhotos.push(...albumPhotos);
      return {
        ...textFields(album, ['id', 'title'] as const),
        title: text(album.title) || text(album.name) || 'Album',
        isLocked,
        photos: albumPhotos,
      };
    });
  } else if (rawPhotos.length > 0) {
    const normalizedList = rawPhotos.map((p) => normalizeSinglePhoto(p, false));
    allPhotos.push(...normalizedList);
    const publicPhotos = allPhotos.filter((p) => !p.isHiddenAlbum);
    const hiddenPhotos = allPhotos.filter((p) => p.isHiddenAlbum);

    albums = [
      {
        id: 'album_002',
        title: 'Gần đây',
        isLocked: false,
        photos: publicPhotos,
      },
    ];

    if (hiddenPhotos.length > 0) {
      albums.push({
        id: 'album_hidden',
        title: 'Mục bị ẩn',
        isLocked: root.hiddenAlbumLocked !== false,
        photos: hiddenPhotos,
      });
    }
  }

  const hasHiddenPhotos = albums.some((a) => a.isLocked || a.photos.some((p) => p.isHiddenAlbum))
    || allPhotos.some((p) => p.isHiddenAlbum);

  const hiddenAlbumLocked = root.hiddenAlbumLocked !== false
    && (albums.some((a) => a.isLocked) || hasHiddenPhotos);

  const lockChallengeId = text(root.lockChallengeId) || 'lock_photos';

  return {
    albums,
    photos: allPhotos,
    hiddenAlbumLocked,
    lockChallengeId,
    hasHiddenPhotos,
  };
}

export interface PhotoEvidenceOptions {
  frame?: PhotoVideoFrame;
  timeSec?: number;
}

export function buildPhotoEvidenceItem(
  photo: PhotoItem,
  caseId: string,
  husbandName: string,
  mode: 'grid' | 'lightbox' | 'exif' = 'lightbox',
  formattedDate?: string,
  options?: PhotoEvidenceOptions,
): UniversalEvidenceItem {
  if (photo.chat) return { ...chatMediaEvidence(photo.chat.message, { ...photo.chat, caseId }), sourceApp: photo.chat.appId };
  const activeFrame = options?.frame;
  const frameImageUrl = activeFrame?.highResUrl || activeFrame?.thumbnailUrl;
  const fallbackImageUrl = photo.highResUrl || photo.thumbnailUrl;
  const imageSrc = frameImageUrl || activeFrame?.artwork?.src || fallbackImageUrl || photo.artwork?.src;
  const resolvedArtwork = frameImageUrl
    ? undefined
    : activeFrame?.artwork ?? (fallbackImageUrl ? undefined : photo.artwork);
  const imagePosition = resolvedArtwork?.position;
  const imageAspect: '3:4' | '4:3' | undefined = imagePosition
    ? (resolvedArtwork?.tileWidth === 400 ? '4:3' : '3:4')
    : undefined;
  const location = photo.locationTag || photo.exif.locationName;
  const rawTimestamp = photo.timestamp || photo.date;
  const dateMatch = rawTimestamp.match(/(\d{1,2}\/\d{1,2}(?:\/\d{4})?)/);
  const timeMatch = rawTimestamp.match(/(\d{1,2}:\d{2})/);
  const eventDate = dateMatch ? dateMatch[1] : undefined;
  const eventTime = timeMatch ? timeMatch[1] : undefined;

  const displayDateTime = rawTimestamp || photo.date;
  let subtitle = location ? (displayDateTime ? `${displayDateTime} • ${location}` : location) : displayDateTime;
  const baseTitle = photo.exif.filename || photo.title;
  const title = photo.isVideo && mode === 'lightbox' && options?.timeSec !== undefined
    ? `${baseTitle} (${formatVideoTime(options.timeSec)})`
    : baseTitle;

  let snippet = '';
  if (mode === 'exif') {
    const dateLabel = formattedDate || displayDateTime;
    subtitle = `${dateLabel} • ${photo.exif.locationName}`;
    snippet = `EXIF [${photo.exif.device}] ${dateLabel} tại ${photo.exif.locationName}. Thông số: ISO ${photo.exif.iso}, tiêu cự ${photo.exif.focalLength}mm, ${photo.exif.aperture}, ${photo.exif.shutterSpeed}.`;
  } else if (mode === 'lightbox' && activeFrame?.caption) {
    snippet = activeFrame.caption;
  }

  const clueRefId = activeFrame?.clueRefId || photo.clueRefId;
  const recordId = activeFrame?.evidenceRecordId || photo.id;
  const isVideo = photo.isVideo || undefined;
  const videoDuration = isVideo ? photo.duration : undefined;
  const videoUrl = isVideo ? photo.videoUrl : undefined;

  return {
    title,
    subtitle,
    snippet,
    suspectToTag: photo.suspectName || husbandName,
    kind: 'photo',
    eventDate,
    eventTime,
    rawTimestamp,
    imageSrc,
    imagePosition,
    imageAspect,
    isVideo,
    videoDuration,
    videoUrl,
    source: {
      caseId,
      recordId,
      clueRefId,
      title,
      subtitle,
      snippet,
      kind: 'photo',
      eventDate,
      eventTime,
      rawTimestamp,
      imageSrc,
      imagePosition,
      imageAspect,
      isVideo,
      videoDuration,
      videoUrl,
    },
  };
}
