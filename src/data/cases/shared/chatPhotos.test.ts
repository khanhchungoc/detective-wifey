import { describe, expect, it } from 'vitest';
import { ALL_CASES } from '..';
import { buildPhotoEvidenceItem, readPhotosData } from '../../../apps/photos/data';
import { readMessagingData } from '../../../apps/internet-messaging/data';
import { tagSuspect } from '../../../features/investigation';
import { chatMediaEvidence } from '../../../shared/content/chatMedia';

const LEVELS = ['case_00', 'case_01', 'case_02', 'case_03'];

const level = (caseId: string) => {
  const config = ALL_CASES[caseId];
  const messaging = readMessagingData(config.appsData['internet-messaging']);
  const media = [...(messaging.threads ?? []), ...(messaging.otherThreads ?? [])].flatMap(thread =>
    (thread.messages ?? []).filter(message => message.type === 'image' || message.type === 'video').map(message => ({ thread, message })));
  return { media, photos: readPhotosData(config.appsData.photos).photos };
};

describe('chat media in the Photos app', () => {
  it.each(LEVELS)('%s holds every chat picture and video exactly once', caseId => {
    const { media, photos } = level(caseId);
    for (const { message } of media) {
      const held = photos.filter(photo => photo.id === (message.photoId || message.galleryId || message.id));
      expect(held, message.id).toHaveLength(1);
      expect(held[0].thumbnailUrl, message.id).toBeTruthy();
    }
  });

  it.each(LEVELS)('%s gives one card for a pin from the chat and from Photos', caseId => {
    const { media, photos } = level(caseId);
    for (const { thread, message } of media.filter(item => !item.message.galleryId)) {
      const chat = chatMediaEvidence(message, { caseId, conversationId: thread.threadId, contactName: thread.contactName });
      const photo = photos.find(item => item.id === (message.photoId || message.id))!;
      const gallery = buildPhotoEvidenceItem(photo, caseId, 'Khải', 'grid');
      expect(gallery.sourceApp).toBe('internet-messaging');
      const first = tagSuspect([], chat.suspectToTag, 'internet-messaging', 1, chat.source);
      const second = tagSuspect(first.suspects, gallery.suspectToTag, gallery.sourceApp!, 2, gallery.source);
      expect(second.added).toBe(false);
      expect(second.suspects).toHaveLength(1);
    }
  });

  it('keeps the clue of the Level 0 laptop photo', () => {
    const photo = level('case_00').photos.find(item => item.id === 'photo_l0_007')!;
    expect(buildPhotoEvidenceItem(photo, 'case_00', 'Khải').source).toMatchObject({ recordId: 'photo_l0_007', clueRefId: 'CLUE-PHOT-07' });
  });
});
