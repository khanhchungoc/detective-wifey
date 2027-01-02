import { recordMoment } from './storyDate';

/**
 * Every picture or video in a messaging app also lives in the Photos app. Authors write it once,
 * in the chat. The Photos record is derived from the composed chats, so it stacks across levels.
 */
type Row = Record<string, unknown>;

const CHAT_APPS = ['internet-messaging', 'messages'] as const;

const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : []);

function chatRecords(apps: Record<string, unknown>, narrativeDate: string): Row[] {
  return CHAT_APPS.flatMap((appId) => {
    const data = (apps[appId] ?? {}) as Row;
    const names = new Map(rows(data.contacts).map((contact) => [contact.id, contact.name]));
    // shortcut: a locked chat thread would show its media in the open album; handle it when a level locks one with media.
    return [...rows(data.threads), ...rows(data.otherThreads)].flatMap((thread) =>
      rows(thread.messages)
        .filter((message) => message.type === 'image' || message.type === 'video')
        .map((message) => {
          const time = String(message.time ?? message.timestamp ?? '');
          const id = String(message.photoId ?? message.galleryId ?? message.id);
          const year = `/${narrativeDate.slice(0, 4)}`;
          return {
            id,
            photoId: id,
            title: message.photoTitle ?? 'Ảnh trong Zola',
            // Authored photos omit the story year, so the same day falls in one date group.
            date: time.split(' ')[0].replace(year, ''),
            timestamp: time,
            description: message.text,
            chat: {
              appId,
              contactName: thread.contactName ?? thread.senderTitle,
              conversationId: thread.threadId,
              senderName: thread.isGroup && message.sender !== 'me' ? message.senderName ?? names.get(message.senderContactId) : undefined,
              message,
            },
          };
        }));
  });
}

/** Adds the chat media to the first open album, newest first. A record Photos already holds is not added. */
export function withChatPhotos(apps: Record<string, unknown>, narrativeDate: string): Record<string, unknown> {
  const photos = apps.photos as Row | undefined;
  const albums = rows(photos?.albums);
  const target = albums.find((album) => album.isLocked !== true);
  if (!target) return apps;
  const held = new Set(albums.flatMap((album) => rows(album.photos)).map((photo) => photo.id));
  const list = [...rows(target.photos)];
  const at = (record: Row) => recordMoment(record, narrativeDate)?.at ?? 0;
  for (const record of chatRecords(apps, narrativeDate)) {
    if (held.has(record.id)) continue;
    held.add(record.id);
    const index = list.findIndex((photo) => at(photo) <= at(record));
    list.splice(index < 0 ? list.length : index, 0, record);
  }
  return { ...apps, photos: { ...photos, albums: albums.map((album) => (album === target ? { ...album, photos: list } : album)) } };
}
