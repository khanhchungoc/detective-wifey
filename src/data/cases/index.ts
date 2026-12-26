import husband01Level00 from './husband_01/level_00';
import husband01Level01 from './husband_01/level_01';
import husband01Level02 from './husband_01/level_02';
import { CaseConfig } from '../../shared/contracts/case-schema';

export const case00 = husband01Level00;
export const case01 = husband01Level01;
export const case02 = husband01Level02;

/** Level 3 is listed as "coming soon" in LEVEL_CATALOG and has no bundled data yet. */
export const ALL_CASES: Record<string, CaseConfig> = {
  case_00: case00,
  case_01: case01,
  case_02: case02,
};
