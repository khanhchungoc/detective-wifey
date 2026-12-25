import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ContactAvatar,
  ContactAvatarButton,
  ContactAvatarPhotoPreview,
  hasContactAvatarPhoto,
  resolveContactAvatar,
} from './ContactAvatar';
import { loadCase } from '../../features/case-runtime';
import { readAppData as readCommsData } from '../../apps/comms/data';
import { readMessagingData } from '../../apps/internet-messaging/data';
import people from '../../data/cases/husband_01/master/people.json';

describe('ContactAvatar', () => {
  it('shows the group icon from data, whatever the group is named', () => {
    const group = renderToStaticMarkup(<ContactAvatar name="Một nhóm mới bất kỳ" isGroup />);
    const person = renderToStaticMarkup(<ContactAvatar name="Một nhóm mới bất kỳ" />);
    expect(group).toContain('<svg');
    expect(person).not.toContain('<svg');
  });

  it('renders distinct sprite sheets for indices 0-15 and 16-27', () => {
    const first = renderToStaticMarkup(<ContactAvatar name="Nguyễn Cú Thành" avatarIndex={16} />);
    const second = renderToStaticMarkup(<ContactAvatar name="Ngọc Bích Hồng" avatarIndex={27} />);
    const legacy = renderToStaticMarkup(<ContactAvatar name="Trần Minh Thư" avatarIndex={6} />);

    expect(first).toContain('contact-avatar-community-sheet.webp');
    expect(first).toContain('0% 0%');
    expect(second).toContain('contact-avatar-community-sheet.webp');
    expect(second).toContain('100% 66.');
    expect(legacy).toContain('contact-avatar-persona-sheet.webp');
  });

  it('assigns every non-service person in people.json and every Zola/Phone contact in Level 0 & Level 1 an avatar or service icon', () => {
    const missingPeople = people.filter(p => p.role !== 'service' && p.avatarIndex === undefined);
    expect(missingPeople).toEqual([]);

    for (const caseId of ['case_00', 'case_01'] as const) {
      const c = loadCase(caseId);
      const messaging = readMessagingData(c.appsData['internet-messaging']);
      for (const contact of messaging.contacts ?? []) {
        const html = renderToStaticMarkup(<ContactAvatar name={contact.name} avatarIndex={contact.avatarIndex} />);
        expect(html, `Zola contact ${contact.name} in ${caseId}`).toMatch(/background-image|<svg/);
      }
      const comms = readCommsData(c.appsData.phone);
      for (const contact of comms.contacts) {
        const html = renderToStaticMarkup(<ContactAvatar name={contact.name} avatarIndex={contact.avatarIndex} />);
        expect(html, `Phone contact ${contact.name} in ${caseId}`).toMatch(/background-image|<svg/);
      }
    }
  });

  it('distinguishes real photo avatars from icons and initials', () => {
    expect(hasContactAvatarPhoto('Anh Tuấn', 15)).toBe(true);
    expect(hasContactAvatarPhoto('Nguyễn Cú Thành', 16)).toBe(true);
    expect(hasContactAvatarPhoto('Lớp Mầm Non Tuổi Thơ')).toBe(true);
    expect(hasContactAvatarPhoto('Nhóm chat', 1, true)).toBe(false);
    expect(hasContactAvatarPhoto('Viettel CSKH')).toBe(false);
    expect(hasContactAvatarPhoto('Người chưa có ảnh')).toBe(false);

    expect(resolveContactAvatar('Anh Tuấn', 6)).toMatchObject({
      kind: 'sprite',
      index: 6,
      column: 2,
      row: 1,
    });
  });

  it('crops the wife slot to her face, away from the man beside her', () => {
    const wife = renderToStaticMarkup(<ContactAvatar name="Vợ" avatarIndex={6} />);
    const neighbour = renderToStaticMarkup(<ContactAvatar name="Vợ" avatarIndex={5} />);
    expect(wife).toContain('background-size:836%');
    expect(neighbour).toContain('background-size:400% 400%');
    expect(renderToStaticMarkup(<ContactAvatarPhotoPreview name="Vợ" avatarIndex={6} />)).not.toContain('x="-600"');
  });

  it('renders fullscreen aspect-preserving previews for persona, community, and standalone photo avatars', () => {
    const spriteHtml = renderToStaticMarkup(<ContactAvatarPhotoPreview name="Anh Tuấn" avatarIndex={5} />);
    expect(spriteHtml).toContain('viewBox="0 0 300 300"');
    expect(spriteHtml).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(spriteHtml).toContain('x="-300"');
    expect(spriteHtml).toContain('y="-300"');

    const communityHtml = renderToStaticMarkup(<ContactAvatarPhotoPreview name="Ngọc Bích Hồng" avatarIndex={27} />);
    expect(communityHtml).toContain('contact-avatar-community-sheet.webp');
    expect(communityHtml).toContain('x="-900"');
    expect(communityHtml).toContain('y="-600"');

    const childHtml = renderToStaticMarkup(<ContactAvatarPhotoPreview name="Lớp Mầm Non Tuổi Thơ" />);
    expect(childHtml).toContain('<img ');
    expect(childHtml).toContain('object-contain');

    expect(resolveContactAvatar('Nguyễn Thị Thu Hương', 15)).toMatchObject({ kind: 'photo' });
    expect(hasContactAvatarPhoto('Nguyễn Thị Thu Hương', 15)).toBe(true);
    const huongHtml = renderToStaticMarkup(<ContactAvatarPhotoPreview name="Nguyễn Thị Thu Hương" avatarIndex={15} />);
    expect(huongHtml).toContain('<img ');
    expect(huongHtml).toContain('nguyen-thi-thu-huong-avatar.webp');

    expect(resolveContactAvatar('Trần Kiều Oanh', 29)).toMatchObject({ kind: 'photo' });
    expect(hasContactAvatarPhoto('Trần Kiều Oanh', 29)).toBe(true);
    const oanhHtml = renderToStaticMarkup(<ContactAvatarPhotoPreview name="Trần Kiều Oanh" avatarIndex={29} />);
    expect(oanhHtml).toContain('<img ');
    expect(oanhHtml).toContain('tran-kieu-oanh-avatar.webp');

    expect(renderToStaticMarkup(<ContactAvatarPhotoPreview name="Nhóm" isGroup />)).toBe('');
  });

  it('renders an accessible >=44x44 trigger button only when the avatar has a photo', () => {
    const photoButton = renderToStaticMarkup(
      <ContactAvatarButton name="Lan Anh" avatarIndex={1} onPreview={vi.fn()} />,
    );
    expect(photoButton).toContain('<button');
    expect(photoButton).toContain('data-avatar-preview-trigger="Lan Anh"');
    expect(photoButton).toContain('min-w-[44px] min-h-[44px]');

    const groupMarkup = renderToStaticMarkup(
      <ContactAvatarButton name="Alpha Team" isGroup onPreview={vi.fn()} />,
    );
    expect(groupMarkup).not.toContain('<button');
  });
});
