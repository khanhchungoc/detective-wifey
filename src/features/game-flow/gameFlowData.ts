import type { ComponentType } from 'react';
import type { CaseConfig, CaseMaster, LevelMetadata } from '../../shared/contracts/case-schema';
import type {
  CaseBriefingData,
  HusbandProfile,
  LevelCardItem,
  LockscreenNotificationItem,
  PhoneLockscreenConfig,
} from '../../shared/contracts/game-flow';
import wifeMinhThuUrl from './assets/wife-minh-thu.webp';
// 3:4 head-and-shoulders dossier portrait (not the phone wallpaper).
import husbandPortraitUrl from '../../shared/assets/husband-01-dossier-portrait.webp';

/** Portrait assets per husband universe. Names and facts come from master data, never from here. */
const PORTRAITS: Record<string, { husband: string; wife: string }> = {
  husband_01: { husband: husbandPortraitUrl, wife: wifeMinhThuUrl },
};

// Story calendar: 15/10 is the night of Level 1 (a Thursday in 2026).
const NARRATIVE_DATE_ISO = '2026-10-15';

/** Short lockscreen date label, e.g. "Th 5, 15 thg 10". */
export function formatNarrativeShortDate(date: Date): string {
  const weekday = date.getDay() === 0 ? 'CN' : `Th ${date.getDay() + 1}`;
  return `${weekday}, ${date.getDate()} thg ${date.getMonth() + 1}`;
}

function buildMasterProfile({ husband, people }: CaseMaster): HusbandProfile[] {
  const portraits = PORTRAITS[husband.husbandId];
  const wife = people.find(person => person.personId === husband.wifePersonId);
  if (!portraits || wife?.birthYear === undefined) return [];
  return [{
    husbandId: husband.husbandId,
    caseCode: husband.caseCode,
    displayName: husband.nickname,
    fullName: husband.fullName,
    age: husband.storyYear - husband.birthYear,
    occupation: husband.occupation,
    teaserQuote: husband.teaserQuote,
    personaTraits: husband.personaTraits,
    wifeProfile: {
      displayName: wife.legalName,
      age: husband.storyYear - wife.birthYear,
      occupation: wife.occupation ?? '',
      portraitUrl: portraits.wife,
      anchors: wife.anchors ?? [],
    },
    portraitUrl: portraits.husband,
  }];
}

export function buildHusbandProfiles(masters: CaseMaster[]): HusbandProfile[] {
  return [
    ...masters.flatMap(buildMasterProfile),
    {
      husbandId: 'husband_02',
      caseCode: 'HỒ SƠ #02',
      displayName: 'Trần Quang Minh',
      fullName: 'Trần Quang Minh',
      age: 34,
      occupation: 'Giám đốc Kinh doanh',
      teaserQuote: '"Hồ sơ đang được thu thập."',
      portraitUrl: husbandPortraitUrl,
      comingSoon: true,
    },
  ];
}

export const GUIDE_CARD_TEASER = 'Lần đầu soi điện thoại chồng? Học nghề ở đây trước.';

export function buildLevelCards(
  availableLevels: LevelMetadata[],
  unlockedMaxLevel: number,
  starRatings: Record<string, number>,
): LevelCardItem[] {
  return availableLevels.map((lvl) => {
    const isGuide = lvl.levelNumber === 0;
    const unlocked = isGuide || lvl.levelNumber <= Math.max(1, unlockedMaxLevel);
    const cleanTitle = lvl.levelTitle.replace(/^MÀN\s+\d+(?:\s*\([^)]*\))?:\s*/i, '').trim();
    return {
      caseId: lvl.caseId,
      husbandId: lvl.husbandId,
      levelNumber: lvl.levelNumber,
      levelTitle: cleanTitle || lvl.levelTitle,
      // The selector file shows story only; difficulty and rule text stay out of it.
      summary: lvl.storySnippet.replace(/^Độ khó:[^)]*\)\.\s*/, ''),
      activeAppCount: lvl.activeAppCount ?? 0,
      allowedStrikes: lvl.allowedStrikes,
      isGuide,
      unlocked,
      bestStars: starRatings[lvl.caseId] ?? 0,
      comingSoon: lvl.comingSoon,
      lockHint: unlocked || lvl.comingSoon ? undefined : `Hoàn thành Màn ${lvl.levelNumber - 1}`,
    };
  });
}

/** The wife's margin note on each level file, by level number. No spoilers: never the culprit, solution or clue app. */
const WIFE_NOTES: Record<number, string> = {
  0: 'Tăng ca mà về vẫn tươi tỉnh thế? Cho em xin bí quyết.',
  1: 'Lần đầu tiên trong đời quên điện thoại. Lạ chưa?',
  2: 'Hoa héo thế này, chắc kẹt xe cùng anh.',
  3: 'Anh bảo chuyện cũ cho qua. Em cho qua... sổ tay.',
};

export function wifeNoteFor(levelNumber: number): string | undefined {
  return WIFE_NOTES[levelNumber];
}

export const BRIEFING_HOOK_QUESTION = 'Bạn có đủ tỉnh táo để tìm ra bằng chứng?';

export function buildCaseBriefing(
  caseConfig: CaseConfig,
  levelTitle: string,
  husband: HusbandProfile,
): CaseBriefingData {
  const husbandSpeaker = `Chồng ${caseConfig.husband.shortName}`;
  const wifeSpeaker = husband.wifeProfile
    ? `Vợ (${husband.wifeProfile.displayName.split(' ').slice(-2).join(' ')})`
    : 'Vợ';
  const storyBriefing = caseConfig.briefing;
  const narrativeTime = caseConfig.deviceMetadata.narrativeTime || '23:45';

  const introBeats = storyBriefing
    ? storyBriefing.introBeats.map((beat) => ({
        beatId: beat.beatId,
        speaker: beat.speaker ?? (beat.speakerRole === 'husband' ? husbandSpeaker : wifeSpeaker),
        speakerRole: beat.speakerRole,
        locationTime: beat.locationTime,
        mood: beat.mood,
        line: beat.line,
      }))
    : [
        {
          beatId: 'intro_1',
          speaker: husbandSpeaker,
          speakerRole: 'husband' as const,
          locationTime: `${narrativeTime} - Ở nhà`,
          mood: 'confident' as const,
          line: '"Vợ ơi, anh mới về, điện thoại anh để đây chút nhé."',
        },
        {
          beatId: 'intro_2',
          speaker: wifeSpeaker,
          speakerRole: 'wife' as const,
          locationTime: `${narrativeTime} - Ở nhà`,
          mood: 'nervous' as const,
          line: '"Sao màn hình điện thoại anh lại vừa sáng lên thông báo mới thế kia..."',
        },
      ];

  // Profile ages are for the husband's first story year; later levels play in later years.
  const firstYear = caseConfig.husband?.storyYear;
  const yearsLater = firstYear && caseConfig.narrativeDate ? Number(caseConfig.narrativeDate.slice(0, 4)) - firstYear : 0;

  return {
    caseId: caseConfig.caseId,
    levelNumber: caseConfig.levelNumber,
    levelTitle,
    husbandId: caseConfig.husbandId,
    husbandName: husbandSpeaker,
    husbandFullName: husband.fullName ?? husband.displayName,
    husbandAge: husband.age && husband.age + yearsLater,
    husbandOccupation: husband.occupation,
    husbandPortraitUrl: husband.portraitUrl,
    personaTraits: husband.personaTraits,
    wifeProfile: husband.wifeProfile && { ...husband.wifeProfile, age: husband.wifeProfile.age + yearsLater },
    hookQuestion: storyBriefing?.hookQuestion || BRIEFING_HOOK_QUESTION,
    statedAlibi: storyBriefing?.statedAlibi || 'Anh giải quyết công việc tới tối muộn mới về.',
    suspicionHook:
      storyBriefing?.suspicionHook ||
      `${narrativeTime}. Điện thoại chồng vừa hiện thông báo mới với nội dung bị ẩn.`,
    allowedStrikes: caseConfig.allowedStrikes,
    // Hidden chats open from the search box, where a wrong code is free.
    hasPinLocks: caseConfig.lockChallenges.some((lock) => lock.targetType !== 'chat'),
    introBeats,
  };
}

export interface LockscreenAppIconMeta {
  appName?: string;
  icon?: ComponentType<{ className?: string }>;
  iconAsset?: string;
  themeGradient?: string;
}

const SENDER_APPS = ['messages', 'internet-messaging', 'ecommerce'];

export function buildLockscreenConfig(
  caseConfig: CaseConfig,
  wallpaperUrl?: string,
  resolveAppIcon?: (appId: string) => LockscreenAppIconMeta | undefined,
): PhoneLockscreenConfig {
  const lockscreenChallenge = caseConfig.lockChallenges.find(
    (challenge) => challenge.targetType === 'app' && challenge.targetId === 'lockscreen',
  );
  // Lock screen mirrors the case's own notification hooks, in full. Message apps write
  // "Sender: content", and the sender becomes the card header.
  const notifications: LockscreenNotificationItem[] = (caseConfig.notifications ?? []).map((toast) => {
    const meta = resolveAppIcon?.(toast.sourceAppId);
    const time = toast.senderTitle.match(/\b\d{1,2}:\d{2}\b/)?.[0];
    const split = SENDER_APPS.includes(toast.sourceAppId) ? toast.snippetBody.indexOf(': ') : -1;
    return {
      id: `lock_${toast.toastId}`,
      appId: toast.sourceAppId,
      appName: meta?.appName ?? toast.sourceAppId,
      icon: meta?.icon,
      iconAsset: meta?.iconAsset,
      themeGradient: meta?.themeGradient,
      ...(split > 0 ? { sender: toast.snippetBody.slice(0, split) } : {}),
      body: split > 0 ? toast.snippetBody.slice(split + 2) : toast.snippetBody,
      timeLabel: time ?? 'Vừa xong',
      targetThreadId: toast.targetThreadId,
    };
  });

  const narrativeDateIso = caseConfig.narrativeDate || NARRATIVE_DATE_ISO;
  const narrativeTime = caseConfig.deviceMetadata.narrativeTime || '23:45';
  const narrativeStartIso = `${narrativeDateIso}T${narrativeTime}:00`;
  return {
    narrativeStartIso,
    narrativeDate: formatNarrativeShortDate(new Date(narrativeStartIso)),
    narrativeTime,
    batteryPercent: caseConfig.deviceMetadata.batteryPercent || '42%',
    wallpaperUrl,
    notifications,
    ...(lockscreenChallenge
      ? {
          passcode: lockscreenChallenge.expectedAnswer,
          passcodeHint: lockscreenChallenge.promptQuestion || 'Gợi ý: Ngày kỷ niệm hoặc ngày đặc biệt trong hồ sơ.',
        }
      : {}),
  };
}
