import type { VerdictType } from '../../../../shared/contracts/case-schema';

export const VERDICT_STAMP_LABELS: Record<VerdictType, string> = {
  cheating: 'BẮT QUẢ TANG NGOẠI TÌNH',
  sugar_relationship: 'VẠCH TRẦN SUGAR MOMMY',
  innocent: 'MINH OAN CHỒNG VÔ TỘI',
};

export const NO_NEXT_LEVEL_NOTE = 'Vụ tiếp theo sắp ra mắt.';

export function getAdvanceLabel(
  verdict: VerdictType,
  endingOutcome: 'divorce' | 'forgive' | null,
  hasNextLevel = true,
): string {
  if (!hasNextLevel) return 'Khép hồ sơ';
  if (verdict === 'innocent') return 'Làm lành & Qua màn';
  if (endingOutcome === 'divorce') return 'Chốt hồ sơ & Qua màn';
  return 'Tha thứ & Qua màn';
}
