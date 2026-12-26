/** One wording for the shared mistake limit. Wrong PINs and failed confrontations use the same count. */
export const STRIKE_LABEL = 'Lượt còn lại';
export const STRIKE_SHARED_NOTE = 'Nhập sai PIN hay đối chất hụt đều mất 1 lượt.';

export const PIN_ERROR_MESSAGE = 'Sai mã PIN. Mất 1 lượt.';

export function strikesLeftText(remaining: number, max: number): string {
  return `${Math.max(0, remaining)}/${max}`;
}
