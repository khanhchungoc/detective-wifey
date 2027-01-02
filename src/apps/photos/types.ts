import type { PhotoArtwork } from './data';
import type { AppId } from '../../shared/contracts/app-contracts';
import type { ChatMediaContext, ChatMediaMessage } from '../../shared/content/chatMedia';

export interface PhotoExif {
  device: string;
  format: string;
  lens: string;
  resolution: string;
  fileSize?: string;
  iso: number | string;
  focalLength: number | string;
  ev: number | string;
  aperture: string;
  shutterSpeed: string;
  locationName: string;
  streetLabels: string[];
  filename: string;
}

export interface PhotoVideoFrame {
  id: string;
  atSec: number;
  thumbnailUrl?: string;
  highResUrl?: string;
  artwork?: PhotoArtwork;
  caption?: string;
  clueRefId?: string;
  evidenceRecordId?: string;
}

export interface PhotoVideoSubtitle {
  startSec: number;
  endSec: number;
  text: string;
}

export interface PhotoItem {
  id: string;
  photoId: string;
  title: string;
  caption?: string;
  description: string;
  date: string;
  timestamp: string;
  suspectName?: string;
  clueRefId?: string;
  artwork?: PhotoArtwork;
  thumbnailUrl?: string;
  highResUrl?: string;
  locationTag?: string;
  isHiddenAlbum: boolean;
  isVideo: boolean;
  duration?: string;
  durationSec?: number;
  frames?: PhotoVideoFrame[];
  subtitles?: PhotoVideoSubtitle[];
  videoUrl?: string;
  exif: PhotoExif;
  /** Set when the picture comes from a chat message. */
  chat?: ChatMediaContext & { appId: AppId; message: ChatMediaMessage };
}

export interface PhotoAlbum {
  id: string;
  title: string;
  isLocked: boolean;
  photos: PhotoItem[];
}

export interface NormalizedPhotosState {
  albums: PhotoAlbum[];
  photos: PhotoItem[];
  hiddenAlbumLocked: boolean;
  lockChallengeId?: string;
  hasHiddenPhotos: boolean;
}
