const PHONE_NUMBER = /(?<!\d)0\d{9}(?!\d)/g;

/** Phone number that appears in both texts, or undefined. */
export function findSharedPhone(first = '', second = ''): string | undefined {
  const numbers = new Set(second.match(PHONE_NUMBER));
  return first.match(PHONE_NUMBER)?.find(number => numbers.has(number));
}
