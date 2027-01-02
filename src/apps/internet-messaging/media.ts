import { chatImage, chatVideo, chatVideoThumb } from '../../shared/content/chatMedia';
import { readMessagingData } from './data';

/** Pictures and videos that this level's chats show. */
export function messagingMedia(payload: unknown): Array<string | undefined> {
  const data = readMessagingData(payload);
  return [...(data.threads ?? []), ...(data.otherThreads ?? [])].flatMap(thread => thread.messages ?? []).flatMap(message =>
    message.type === 'video' ? [chatVideo(message.videoAsset), chatVideoThumb(message.videoThumb)]
      : message.type === 'image' ? [chatImage(message.imageAsset)] : []);
}
