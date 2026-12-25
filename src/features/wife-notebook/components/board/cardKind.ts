export type CardKind = 'receipt' | 'shipping' | 'call' | 'chat' | 'paper';

const KIND_BY_APP: Record<string, CardKind> = {
  banking: 'receipt',
  ecommerce: 'shipping',
  phone: 'call',
  'internet-messaging': 'chat',
  messages: 'chat',
};

export function getCardKind(sourceAppId?: string): CardKind {
  return (sourceAppId && KIND_BY_APP[sourceAppId]) || 'paper';
}

export const CARD_KIND_HEADING: Record<Exclude<CardKind, 'paper'>, string> = {
  receipt: 'Biên lai',
  shipping: 'Phiếu giao hàng',
  call: 'Phiếu nhắn điện thoại',
  chat: 'Bản in tin nhắn',
};

const PHONE = /(?<!\d)(?:\+84|0)(?:[ .-]?\d){9}(?!\d)/;
const MONEY = /\d{1,3}(?:[.,]\d{3})+\s*(?:đ|₫|VND|VNĐ)/i;

/** A line that is nothing but a phone number. */
export const isPhoneLine = (line: string) => PHONE.test(line) && line.replace(PHONE, '').trim().length === 0;
export const isMoneyLine = (line: string) => MONEY.test(line) && line.trim().length <= 24;
/** Text with a number the player must compare is never clamped. */
export const hasDecisiveFact = (text: string) => PHONE.test(text) || MONEY.test(text);
