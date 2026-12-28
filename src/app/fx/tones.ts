/** The colours of `tokens.css` for light, which is not made of styles. */
import type { Rgb } from './sprites.ts';

export const WHITE: Rgb = [1, 1, 1];

const known = new Map<string, Rgb>();

/** What a token stands for, in the light of a nation if it depends on one. */
export function toneOf(token: `--${string}`, nation = ''): Rgb {
  const key = nation + token;
  let tone = known.get(key);
  if (!tone) {
    const probe = document.createElement('i');
    probe.dataset.nation = nation;
    document.body.append(probe);
    tone = parse(getComputedStyle(probe).getPropertyValue(token));
    probe.remove();
    known.set(key, tone);
  }
  return tone;
}
const parse = (text: string): Rgb => {
  const n = Number.parseInt(text.trim().slice(1), 16);
  return Number.isNaN(n) ? WHITE : [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Part of the way from one colour to another. */
export const between = (a: Rgb, b: Rgb, part: number): Rgb => [
  a[0] + (b[0] - a[0]) * part,
  a[1] + (b[1] - a[1]) * part,
  a[2] + (b[2] - a[2]) * part,
];

/** A pure colour from the rainbow, from 0 to 1 and round again. */
export function hue(at: number): Rgb {
  const channel = (shift: number): number =>
    Math.min(1, Math.max(0, Math.abs(((((at + shift) % 1) + 1) % 1) * 6 - 3) - 1)) * 0.75 + 0.25;
  return [channel(0), channel(2 / 3), channel(1 / 3)];
}
