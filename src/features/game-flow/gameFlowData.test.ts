import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getAvailableLevels, getCaseMasters, loadCase } from '../case-runtime';
import { buildCaseBriefing, buildHusbandProfiles, buildLevelCards, buildLockscreenConfig } from './gameFlowData';
import { LevelContextBriefing } from './LevelContextBriefing';

describe('buildLockscreenConfig for Level 1', () => {
  it('shows both messaging notifications and the 8% charging battery', () => {
    const config = buildLockscreenConfig(loadCase('case_01'));
    expect(config.batteryPercent).toBe('8%');
    expect(config.narrativeTime).toBe('23:45');
    expect(config.notifications.map((n) => [n.appId, n.timeLabel])).toEqual([
      ['internet-messaging', '22:58'],
      ['internet-messaging', '23:42'],
    ]);
    expect(config.passcode).toBeUndefined();
  });
});

describe('buildLockscreenConfig notification text', () => {
  const cards = (caseId: string) =>
    buildLockscreenConfig(loadCase(caseId)).notifications.map((n) => [n.sender, n.body]);

  it('makes the sender the header for message and shop apps', () => {
    expect(cards('case_00')).toEqual([
      ['Tùng Sửa Xe', 'Áo khoác anh để quên em cất rồi, mai rảnh em gửi lại nhé.'],
    ]);
    expect(cards('case_02')).toEqual([
      ['Tiệm Hoa Ban Mai', 'Cảm ơn anh đã đặt 2 bó hoa! Đánh giá để nhận voucher 20k nhé.'],
      ['Vy Góc Phố - Đừng Nghe', 'Áo khoác em gửi lễ tân công ty anh rồi nhé.'],
    ]);
  });

  it('splits at the first ": " only, so a group member stays in the body', () => {
    expect(cards('case_01')).toEqual([
      ['Anh Tuấn Thợ Điện', 'Sáng mai anh vào lắp sớm. Em yên tâm, không để bà ấy biết đâu.'],
      ['Hội Poker Tối Thứ 6', 'A9: Thịnh còn nợ anh 2 phỉnh tuần trước đấy nhé, đừng có lặn 😏'],
    ]);
  });

  it('keeps the app name without ": " and never splits a banking notice', () => {
    expect(cards('case_03')).toEqual([
      [undefined, 'Bạn có 1 tin nhắn mới'],
      [undefined, '+3.500.000 đ từ NGOC BICH HONG: Gui em Thinh'],
    ]);
  });
});

describe('buildLockscreenConfig notification targets', () => {
  it('passes the conversation of each notification through, and none in the Level 0 tutorial', () => {
    const targets = (caseId: string) => buildLockscreenConfig(loadCase(caseId)).notifications.map((n) => n.targetThreadId);
    expect(targets('case_00')).toEqual([undefined]);
    expect(targets('case_01')).toEqual(['thread_004', 'thread_046']);
    expect(targets('case_02')).toEqual(['shopchat_l2_flower', 'thread_l0_001']);
    expect(targets('case_03')).toEqual(['thread_l3_oanh', undefined]);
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

  it('keeps all three levels playable with their own open apps', () => {
    const cards = buildLevelCards(getAvailableLevels('husband_01'), 3, {});
    expect(cards.map((c) => c.caseId)).toEqual(['case_00', 'case_01', 'case_02', 'case_03']);
    expect(cards.some((c) => c.comingSoon)).toBe(false);
    expect(cards.find((c) => c.caseId === 'case_02')?.activeAppCount).toBe(8);
    expect(cards.find((c) => c.caseId === 'case_03')?.activeAppCount).toBe(10);
  });

  it('ships bundled data for case_02 and case_03', () => {
    const case02 = loadCase('case_02');
    expect(case02.levelNumber).toBe(2);
    expect(case02.allowedStrikes).toBe(4);
    expect(buildLockscreenConfig(case02).passcode).toBeUndefined();
    expect(loadCase('case_03').allowedStrikes).toBe(3);
  });
});

describe('buildCaseBriefing', () => {
  it('reads persona and wife profile from the husband profile SSOT', () => {
    const [husband] = buildHusbandProfiles(getCaseMasters());
    const briefing = buildCaseBriefing(loadCase('case_01'), 'Điện thoại ngoài phòng tắm', husband);
    expect(briefing.personaTraits).toBe(husband.personaTraits);
    expect(briefing.wifeProfile).toStrictEqual(husband.wifeProfile);
    const nextYear = buildCaseBriefing(loadCase('case_02'), 'Màn 2', husband);
    expect(nextYear.husbandAge).toBe(husband.age! + 1);
    expect(nextYear.wifeProfile?.age).toBe(husband.wifeProfile!.age + 1);
    expect(briefing.hookQuestion).toBe('Máy còn 8% pin. Ai đang nhắn cho chồng bạn lúc gần nửa đêm?');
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
    expect(cards[1].summary.startsWith('Anh đi tắm')).toBe(true);
  });
});

describe('briefing mission block', () => {
  const render = (caseId: string) => {
    const [husband] = buildHusbandProfiles(getCaseMasters());
    const briefing = buildCaseBriefing(loadCase(caseId), 'Màn', husband);
    return renderToStaticMarkup(createElement(LevelContextBriefing, { briefing, mode: 'recall' }));
  };

  it('keeps "Cách chơi" collapsed on Levels 1-3 and the couple profiles closed on all levels', () => {
    for (const caseId of ['case_00', 'case_01', 'case_02', 'case_03']) {
      const html = render(caseId);
      if (caseId !== 'case_00') expect(html).toContain('<details data-briefing-mission="true" class=');
      expect(html).toContain('<details data-briefing-profiles="true" class=');
      expect(html).not.toContain('open=""');
    }
  });

  it('leaves the mission box to the tutorial on Level 0', () => {
    const html = render('case_00');
    expect(html).not.toContain('data-briefing-mission');
    expect(html).not.toContain('Nhấn giữ chi tiết đáng ngờ để ghim');
    expect(html).toContain('data-briefing-suspicion');
    expect(html).not.toContain('data-briefing-rules');
  });

  it('states the case strike limit, and mentions PINs only when a wrong PIN costs a strike', () => {
    const level1 = render('case_01');
    expect(level1).toContain('Nhấn giữ chi tiết đáng ngờ để ghim');
    expect(level1).toContain(`Sai ${loadCase('case_01').allowedStrikes} lần là bị lộ.`);
    expect(level1).not.toContain('mã PIN');
    expect(render('case_02')).not.toContain('mã PIN');
    expect(render('case_03')).toContain(
      `Sai ${loadCase('case_03').allowedStrikes} lần là bị lộ, tính cả nhập sai mã PIN.`,
    );
  });
});
