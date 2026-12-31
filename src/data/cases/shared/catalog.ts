import type { CaseConfig, CaseMaster, LevelMetadata } from '../../../shared/contracts/case-schema';
import type { LevelParts } from './composeLevel';

export interface HusbandCases {
  master: CaseMaster;
  /** In play order. */
  levels: Array<{ parts: LevelParts; config: CaseConfig }>;
  /** Listed in the selector without bundled data. */
  comingSoon?: LevelMetadata[];
}

const strings = (value: unknown): string[] => (Array.isArray(value) ? (value as string[]) : []);

function levelMetadata({ meta }: LevelParts): LevelMetadata {
  const catalog = meta.catalog as { title: string; snippet: string };
  const levelNumber = meta.levelNumber as LevelMetadata['levelNumber'];
  const grayed = new Set(strings(meta.grayedOutAppIds));
  return {
    caseId: String(meta.caseId),
    husbandId: String(meta.husbandId),
    levelNumber,
    levelTitle: catalog.title,
    storySnippet: catalog.snippet,
    allowedStrikes: Number(meta.allowedStrikes),
    unlockRequirementLevel: levelNumber,
    activeAppCount: strings(meta.activeAppIds).filter((id) => !grayed.has(id)).length,
  };
}

export const buildLevelCatalog = (husbands: HusbandCases[]): LevelMetadata[] =>
  husbands.flatMap(({ levels, comingSoon }) => [...levels.map((level) => levelMetadata(level.parts)), ...(comingSoon ?? [])]);
