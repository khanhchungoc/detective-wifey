import husband01Level00, { parts as husband01Level00Parts } from './husband_01/level_00';
import husband01Level01, { parts as husband01Level01Parts } from './husband_01/level_01';
import husband01Level02, { parts as husband01Level02Parts } from './husband_01/level_02';
import husband01ComingSoon from './husband_01/coming-soon.json';
import { husband01Master } from './husband_01/master';
import { buildLevelCatalog, type HusbandCases } from './shared/catalog';
import type { CaseConfig, LevelMetadata } from '../../shared/contracts/case-schema';

/** The one registry. A new husband or level is a data folder plus its entry here. */
export const HUSBANDS: HusbandCases[] = [
  {
    master: husband01Master,
    levels: [
      { parts: husband01Level00Parts, config: husband01Level00 },
      { parts: husband01Level01Parts, config: husband01Level01 },
      { parts: husband01Level02Parts, config: husband01Level02 },
    ],
    comingSoon: husband01ComingSoon as LevelMetadata[],
  },
];

export const LEVEL_CATALOG: LevelMetadata[] = buildLevelCatalog(HUSBANDS);

export const case00 = husband01Level00;
export const case01 = husband01Level01;
export const case02 = husband01Level02;

/** Bundled datasets by case ID. "Coming soon" levels have none. */
export const ALL_CASES: Record<string, CaseConfig> = Object.fromEntries(
  HUSBANDS.flatMap(({ levels }) => levels.map(({ config }) => [config.caseId, config])),
);
