import type { VerdictType } from '../../../../shared/contracts/case-schema';

export const VERDICT_STAMP_LABELS: Record<VerdictType, string> = {
  cheating: 'BẮT QUẢ TANG NGOẠI TÌNH',
  sugar_relationship: 'VẠCH TRẦN SUGAR DADDY',
  innocent: 'MINH OAN CHỒNG VÔ TỘI',
};

export function getAdvanceLabel(verdict: VerdictType, endingOutcome: 'divorce' | 'forgive' | null): string {
  if (verdict === 'innocent') return 'Làm lành & Qua màn';
  if (endingOutcome === 'divorce') return 'Chốt hồ sơ & Qua màn';
  return 'Tha thứ & Qua màn';
}
