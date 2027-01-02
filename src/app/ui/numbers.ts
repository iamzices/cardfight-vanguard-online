/** How numbers are written, the same everywhere. */

import { isInfinite } from '#engine/types.ts';

/** `13,000`, or `−2,000`; an over trigger's hundred million becomes `100M`, because nobody reads that many digits. */
export function amount(n: number): string {
  if (n < 0) return `−${amount(-n)}`;
  if (isInfinite(n)) return '∞';
  return n >= 10_000_000 ? `${Math.floor(n / 1_000_000)}M` : n.toLocaleString('en');
}
/** Only the thousands, for a strip of a card that has no room for more. */
export const brief = (n: number): string => (Math.abs(n) >= 10_000_000 ? amount(n) : amount(n / 1000));
/** `+10,000` or `−5,000`. */
export const signed = (n: number): string => (n < 0 ? amount(n) : `+${amount(n)}`);

/** `4x`. The sign for it is a mere speck in the font of the numbers. */
export const times = (n: number): string => `${n}x`;

/** `1 card`, `6,398 cards`. */
export const count = (n: number, one: string, many = `${one}s`): string =>
  `${amount(n)} ${n === 1 ? one : many}`;
