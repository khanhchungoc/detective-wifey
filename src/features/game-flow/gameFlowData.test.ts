import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getAvailableLevels, getCaseMasters, loadCase } from '../case-runtime';
import { buildCaseBriefing, buildHusbandProfiles, buildLevelCards, buildLockscreenConfig } from './gameFlowData';
import { LevelContextBriefing } from './LevelContextBriefing';

describe('buildLockscreenConfig for Level 1', () => {
  it('shows two masked messaging notifications and the 8% charging battery', () => {
    const config = buildLockscreenConfig(loadCase('case_01'));
    expect(config.batteryPercent).toBe('8%');
    expect(config.narrativeTime).toBe('23:45');
    expect(config.notifications.map((n) => [n.appId, n.timeLabel])).toEqual([
      ['internet-messaging', '22:58'],
      ['internet-messaging', '23:42'],
    ]);
    // Masked bodies never reveal sender names or text.
    expect(config.notifications.every((n) => n.maskedBody === 'Bạn có 1 tin nhắn mới')).toBe(true);
    expect(config.passcode).toBeUndefined();
  });
});

describe('buildLockscreenConfig narrative clock', () => {
  it('derives the story start and short date label from one source', () => {
    const config = buildLockscreenConfig(loadCase('case_01'));
    expect(config.narrativeStartIso).toBe('2026-10-15T23:45:00');
    expect(config.narrativeDate).toBe('Th 5, 15 thg 10');
  });
});

describe('buildLevelCards', () => {
  it('puts a playable Màn 0 guide file before the real cases', () => {
    const cards = buildLevelCards(getAvailableLevels('husband_01'), 1, {});
    expect(cards[0]).toMatchObject({ caseId: 'case_00', levelNumber: 0, isGuide: true, unlocked: true });
    expect(cards[0].comingSoon).toBeFalsy();
    expect(cards.slice(1).map((c) => c.levelNumber)).toEqual([1, 2, 3]);
    expect(cards.filter((c) => c.levelNumber === 1)).toHaveLength(1);
  });

  it('marks only Màn 3 as coming soon, and keeps Màn 1 & Màn 2 playable', () => {
    const cards = buildLevelCards(getAvailableLevels('husband_01'), 2, {});
    const card03 = cards.find((c) => c.caseId === 'case_03');
    expect(card03?.comingSoon).toBe(true);
    expect(card03?.lockHint).toBeUndefined();
    expect(cards.find((c) => c.caseId === 'case_01')?.comingSoon).toBeFalsy();
    expect(cards.find((c) => c.caseId === 'case_02')?.comingSoon).toBeFalsy();
    expect(cards.find((c) => c.caseId === 'case_02')?.activeAppCount).toBe(10);
  });

  it('lists only case_03 as coming soon and ships bundled data for case_02', () => {
    const levels = getAvailableLevels('husband_01');
    expect(levels.filter((l) => l.comingSoon).map((l) => l.caseId)).toEqual(['case_03']);
    const case02 = loadCase('case_02');
    expect(case02.levelNumber).toBe(2);
    expect(case02.allowedStrikes).toBe(4);
    expect(buildLockscreenConfig(case02).passcode).toBeUndefined();
    expect(() => loadCase('case_03')).toThrow();
  });
});

describe('buildCaseBriefing', () => {
  it('reads persona and wife profile from the husband profile SSOT', () => {
    const [husband] = buildHusbandProfiles(getCaseMasters());
    const briefing = buildCaseBriefing(loadCase('case_01'), 'Điện thoại ngoài phòng tắm', husband);
    expect(briefing.personaTraits).toBe(husband.personaTraits);
    expect(briefing.wifeProfile).toBe(husband.wifeProfile);
    expect(briefing.hookQuestion).toBe('Bạn có đủ tỉnh táo để tìm ra bằng chứng?');
    expect(briefing.introBeats.map((b) => b.speakerRole)).toEqual(['husband', 'wife', 'husband', 'wife', 'wife']);
  });

  it('builds distinct narrative dates and briefings for Level 0 vs Level 1', () => {
    const [husband] = buildHusbandProfiles(getCaseMasters());
    const case00 = loadCase('case_00');
    const case01 = loadCase('case_01');

    const lock00 = buildLockscreenConfig(case00);
    const lock01 = buildLockscreenConfig(case01);
    expect(lock00.narrativeStartIso).toBe('2026-09-12T22:15:00');
    expect(lock00.narrativeDate).toBe('Th 7, 12 thg 9');
    expect(lock01.narrativeStartIso).toBe('2026-10-15T23:45:00');
    expect(lock01.narrativeDate).toBe('Th 5, 15 thg 10');

    const brief00 = buildCaseBriefing(case00, 'Cà phê tối 12/09', husband);
    const brief01 = buildCaseBriefing(case01, 'Điện thoại ngoài phòng tắm', husband);
    expect(brief00.statedAlibi).not.toBe(brief01.statedAlibi);
    expect(brief00.suspicionHook).not.toBe(brief01.suspicionHook);
    expect(brief00.hookQuestion).not.toBe(brief01.hookQuestion);
    expect(brief00.introBeats).not.toEqual(brief01.introBeats);
  });
});

describe('buildLevelCards summaries', () => {
  it('drops the difficulty prefix from case file summaries', () => {
    const cards = buildLevelCards(getAvailableLevels('husband_01'), 1, {});
    expect(cards.slice(1).every((c) => !c.summary.startsWith('Độ khó'))).toBe(true);
    expect(cards[1].summary.startsWith('23:45')).toBe(true);
  });
});

describe('briefing mission block', () => {
  const render = (caseId: string) => {
    const [husband] = buildHusbandProfiles(getCaseMasters());
    const briefing = buildCaseBriefing(loadCase(caseId), 'Màn', husband);
    return renderToStaticMarkup(createElement(LevelContextBriefing, { briefing, mode: 'recall' }));
  };

  it('tells Level 0 players that a wrong confrontation is free', () => {
    const html = render('case_00');
    expect(html).toContain('Nhấn giữ chi tiết đáng ngờ để ghim');
    expect(html).toContain('Màn hướng dẫn: đối chất sai không bị trừ lượt.');
    expect(html).not.toContain('Được sai');
  });

  it('states the case strike limit, and mentions PINs only when the case has locks', () => {
    const level1 = render('case_01');
    expect(level1).toContain(`Sai ${loadCase('case_01').allowedStrikes} lần là bị lộ.`);
    expect(level1).not.toContain('mã PIN');
    expect(render('case_02')).toContain(
      `Sai ${loadCase('case_02').allowedStrikes} lần là bị lộ, tính cả nhập sai mã PIN.`,
    );
  });
});
