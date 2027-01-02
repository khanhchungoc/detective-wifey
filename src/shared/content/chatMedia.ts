import type { EvidenceSource, UniversalEvidenceItem } from '../contracts/evidence';
import familyMeal from '../assets/chat/family-meal.webp';
import laptopReflection from '../assets/chat/l0-photo-laptop-reflection.webp';
import footballBoots from '../assets/chat/football-boots.webp';
import officeServerClip from '../assets/chat/office-server-clip.mp4';
import officeThumb from '../assets/chat/office-thumb.webp';

// Case data selects bundled media; external URLs are never loaded from messages.
const images: Record<string, string> = {
  'family-meal': familyMeal,
  'l0-photo-laptop-reflection': laptopReflection,
  'football-boots': footballBoots,
  'office-thumb': officeThumb,
};
const videos: Record<string, string> = {
  'office-server-clip': officeServerClip,
};

export const chatImage = (asset?: string): string | undefined => (asset ? images[asset] : undefined);
export const chatVideo = (asset?: string): string | undefined => (asset ? videos[asset] : undefined);
export const chatVideoThumb = (asset?: string): string | undefined => (asset ? images[asset] : officeThumb);

/** The card name of a picture that is its own clue (a message with `photoId`). */
export const PHOTO_CARD_NAME = 'Ảnh anh gửi';

/** A picture or video of a chat message, as the Photos app and the chat viewer need it. */
export interface ChatMediaMessage {
  id: string;
  text: string;
  time?: string;
  timestamp?: string;
  photoId?: string;
  clueRefId?: string;
  imageAsset?: string;
  imageAlt?: string;
  videoAsset?: string;
  videoThumb?: string;
  videoDuration?: string;
}

export interface ChatMediaContext {
  caseId?: string;
  conversationId?: string;
  contactName: string;
  /** Group chats only. */
  senderName?: string;
}

/**
 * The one evidence card of a chat picture or video. The chat viewer and the Photos app both
 * build it here, so pinning from either place gives the same card.
 */
export function chatMediaEvidence(message: ChatMediaMessage, context: ChatMediaContext): UniversalEvidenceItem {
  const cardName = message.photoId ? PHOTO_CARD_NAME : context.contactName;
  const conversationId = message.photoId ? undefined : context.conversationId;
  const video = chatVideo(message.videoAsset);
  const imageSrc = video ? chatVideoThumb(message.videoThumb) : chatImage(message.imageAsset);
  const shared = {
    title: cardName,
    snippet: message.imageAlt || message.text,
    kind: imageSrc ? 'photo' as const : 'message' as const,
    conversationId,
    imageAspect: message.photoId ? '3:4' as const : undefined,
    visibleAlias: cardName,
    eventTime: message.time || message.timestamp,
    imageSrc,
    ...(video ? { isVideo: true, videoDuration: message.videoDuration, videoUrl: video } : {}),
  };
  const source: EvidenceSource | undefined = context.caseId
    ? { ...shared, caseId: context.caseId, recordId: message.photoId || message.id, clueRefId: message.clueRefId, senderName: context.senderName }
    : undefined;
  return { ...shared, subtitle: `${context.contactName} · ${message.time}`, suspectToTag: cardName, source };
}
