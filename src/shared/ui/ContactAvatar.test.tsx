import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ContactAvatar } from './ContactAvatar';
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
});
