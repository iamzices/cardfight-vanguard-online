import type { ReactNode } from 'react';
import type { Nation } from '#engine/types.ts';

/*
 * What stands in the circle of a nation's vanguard, after the outline of its emblem: some marks in the rim, between the
 * radii 86 and 98, and a figure inside of it. Everything lies on a square of 200 units with the circle's centre at 100.
 */

const RIM = 86;

/** The point at an angle, in degrees clockwise from the top, and at a distance from the centre. */
function at(angle: number, radius: number): string {
  const turn = ((angle - 90) * Math.PI) / 180;
  return `${(100 + radius * Math.cos(turn)).toFixed(1)} ${(100 + radius * Math.sin(turn)).toFixed(1)}`;
}
/** The same shape several times around the centre. */
const around = (count: number, shape: (angle: number, i: number) => string): string =>
  Array.from({ length: count }, (_, i) => shape((360 / count) * i, i)).join('');
const polygon = (corners: number, radius: number, turn = 0): string =>
  `M${around(corners, (angle) => `${at(angle + turn, radius)} `)}Z`;
/** A leaf from one distance to another. The larger the radius of its edges, the narrower it is. */
const leaf = (angle: number, from: number, to: number, edge: number): string =>
  `M${at(angle, from)}A${edge} ${edge} 0 0 1 ${at(angle, to)}A${edge} ${edge} 0 0 1 ${at(angle, from)}Z`;

/** Leans the way fire is blown. */
const flame = (a: number): string =>
  `M${at(a - 3.4, 87.6)}Q${at(a - 2.4, 93.6)} ${at(a + 3.6, 96.2)}Q${at(a + 1.2, 91)} ${at(a + 2.6, 87.6)}Z`;
const tooth = (a: number): string =>
  `${at(a - 11.1, 72)} ${at(a - 7.5, 81.5)} ${at(a + 7.5, 81.5)} ${at(a + 11.1, 72)} `;
const rib = (a: number): string => {
  const pairs = [74, 65, 56].map((r, i) => {
    const [aside, out] = [7 + 2 * i, r + 5 + 2 * i];
    return `M${at(a - aside, out)}L${at(a, r)} ${at(a + aside, out)}`;
  });
  return `M${at(a, RIM)}L${at(a, 52)}${pairs.join('')}`;
};
const ray = (a: number, i: number): string => `M${at(a, i % 2 ? 77 : 68)}L${at(a, RIM)}`;
const bow = (a: number): string => `M100 100A43 43 0 1 1 ${at(a, RIM)}A43 43 0 1 1 100 100`;
/** Lines across the whole circle, both ways. */
const GRID = Array.from({ length: 9 }, (_, i) => {
  const from = 17.2 * (i - 4);
  const half = Math.sqrt(RIM ** 2 - from ** 2);
  const [a, b, c] = [100 + from, 100 - half, 100 + half].map((n) => n.toFixed(1));
  return `M${a} ${b}V${c}M${b} ${a}H${c}`;
}).join('');

/** Short strokes in the rim, as on an instrument. */
const Ticks = () => <circle cx="100" cy="100" r="91" strokeWidth="5" strokeDasharray="1 6.94" opacity=".8" />;
const Inner = () => <circle cx="100" cy="100" r="60.8" strokeWidth="1" opacity=".7" />;
const Line = ({ d, width = 1.4, opacity = 0.85 }: { d: string; width?: number; opacity?: number }) => (
  <path d={d} strokeWidth={width} opacity={opacity} />
);
const Solid = ({ d }: { d: string }) => <path d={d} fill="currentColor" stroke="none" opacity=".9" />;

export const FIGURES: Record<Nation | 'any', ReactNode> = {
  // Two squares, as on the back of every card.
  any: (
    <>
      <Ticks />
      <Line d={polygon(4, RIM) + polygon(4, RIM, 45)} />
      <Inner />
    </>
  ),
  // A hexagon and a star, in a ring of fire.
  'dragon-empire': (
    <>
      <Solid d={around(30, flame)} />
      <Line d={polygon(6, RIM)} />
      <Line d={polygon(3, RIM) + polygon(3, RIM, 180)} width={1.1} opacity={0.7} />
      <Inner />
    </>
  ),
  // A gear.
  'dark-states': (
    <>
      <Ticks />
      <Line d={`M${around(12, tooth)}Z`} />
      <circle cx="100" cy="100" r="66.4" strokeWidth="6" strokeDasharray="1 7.691" opacity=".65" />
      <Inner />
    </>
  ),
  // A diamond on a screen.
  'brandt-gate': (
    <>
      <Ticks />
      <circle cx="100" cy="100" r="92" strokeWidth="10" strokeDasharray="2.4 69.857" strokeDashoffset="1.2" />
      <Line d={polygon(4, RIM)} />
      <Line d={GRID} width={0.8} opacity={0.5} />
    </>
  ),
  // A triangle that light falls through.
  'keter-sanctuary': (
    <>
      <Ticks />
      <Line d={polygon(3, RIM, 180) + polygon(3, 74, 180)} />
      <Line d={around(48, ray)} width={0.9} opacity={0.55} />
      <Inner />
    </>
  ),
  // Four leaves in a wreath of small ones.
  stoicheia: (
    <>
      <Solid d={around(30, (a) => leaf(a - 3, 87.8, 96.2, 6.3))} />
      <Line d={around(4, (a) => leaf(a, 22, RIM, 34.9))} />
      <Line d={around(4, rib)} width={0.9} opacity={0.7} />
      <Inner />
    </>
  ),
  // A rosette in a string of pearls.
  'lyrical-monasterio': (
    <>
      <circle cx="100" cy="100" r="92" strokeWidth="4" strokeLinecap="round" strokeDasharray="0 12.043" />
      <Line d={around(8, (a) => bow(a + 22.5))} width={1.1} opacity={0.8} />
    </>
  ),
};
