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
/** One of four arcs that meet between its ends and the next. */
const lobe = (a: number): string => `A47.4 47.4 0 0 1 ${at(a + 45, 66)}`;
/** The feathers of an arrow. */
const feather = (a: number): string => `M${at(a - 2, 88.5)}L${at(a + 1.5, 92)} ${at(a - 2, 95.5)}`;
/** Signs made of straight cuts: degrees aside of the middle, and how far outside of the rim's. */
const RUNES = [
  [
    [-1, -4, -1, 4, 1.8, 2.2],
    [-1, 0, 1.8, -1.8],
  ],
  [[-1.4, -4, -1.4, 4, 1.4, 2, -1.4, 0, 1.6, -4]],
  [
    [0, -4, 0, 4],
    [-2, 1.4, 0, 4, 2, 1.4],
  ],
  [
    [0, -4, 0, 4],
    [-2, 4, 0, 0.6, 2, 4],
  ],
  [
    [-1.8, -4, -1.8, 4, 1.8, 0, 1.8, 4],
    [1.8, 0, 1.8, -4],
  ],
  [[-1.8, -4, 1.8, 1, 0, 4, -1.8, 1, 1.8, -4]],
  [
    [0, -4, 0, 4],
    [-1.7, 1.6, 1.7, -1.6],
  ],
  [
    [-1.8, 4, 1.8, -4],
    [-1.8, -4, 1.8, 4],
  ],
];
const rune = (a: number, i: number): string =>
  RUNES[i % RUNES.length]!.map(
    (cut) => `M${cut.map((n, j) => (j % 2 ? '' : `${at(a + n, 92 + cut[j + 1]!)} `)).join('')}`,
  ).join('');
/** A soul on its way, with its tail behind it. */
const soul = (a: number): string =>
  `M${at(a - 5, 94.8)}Q${at(a, 97)} ${at(a + 3.1, 94)}A2.4 2.4 0 0 0 ${at(a + 2.2, 89.5)}Q${at(a - 1, 89.4)} ${at(a - 5, 94.8)}Z`;
/** What a guitar is played with. */
const pick = (a: number): string => `M${at(a - 2.3, 95)}L${at(a + 2.3, 95)} ${at(a, 89.3)}Z`;
/** A star of any number of points, by the distances of these and of the corners between them. */
const star = (points: number, outer: number, inner: number, turn = 0): string =>
  `M${around(points, (a) => `${at(a + turn, outer)} ${at(a + turn + 180 / points, inner)} `)}Z`;
const blade = (a: number): string => `M${at(a - 4.6, 87.6)}L${at(a + 3.6, 96.4)} ${at(a + 2.6, 87.6)}Z`;
const turning = (a: number): string => `M100 100A43 43 0 0 1 ${at(a, RIM)}`;
const slash = (a: number): string => `M${at(a - 2.6, 88)}L${at(a + 2.6, 96)}`;
/** One side of a butterfly. `s` is -1 for the other one. */
const wing = (s: number): string => {
  const x = (n: number): number => 100 + s * n;
  return `M${x(2)} 88C${x(12)} 50 ${x(56)} 30 ${x(73)} 54.5C${x(80)} 82 ${x(42)} 104 ${x(3)} 104C${x(42)} 108 ${x(60)} 130 ${x(50)} 152C${x(38)} 168 ${x(8)} 150 ${x(2)} 118`;
};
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
  // The guard of a sword.
  'touken-ranbu': (
    <>
      <Line d={around(48, feather)} width={1.1} />
      <Line d={`M${at(-45, 66)}${around(4, lobe)}Z`} />
      <Line d={around(4, (a) => leaf(a + 45, 63, RIM, 15))} width={1.1} opacity={0.7} />
      <Inner />
    </>
  ),
  // Three triangles, in a ring of runes.
  'record-of-ragnarok': (
    <>
      <Line d={around(24, rune)} width={1.2} />
      <Line d={[0, 40, 80].map((turn) => polygon(3, RIM, turn)).join('')} width={1.2} opacity={0.8} />
      <Inner />
    </>
  ),
  // A star in one line, in a ring of souls.
  'shaman-king': (
    <>
      <Solid d={around(24, soul)} />
      <Line d={`M${[0, 144, 288, 72, 216].map((a) => at(a, RIM)).join('L')}Z`} />
      <Line d={polygon(5, RIM)} width={0.9} opacity={0.6} />
      <Inner />
    </>
  ),
  // Two stars, in a ring of picks.
  'bang-dream': (
    <>
      <Solid d={around(30, pick)} />
      <Line d={star(5, RIM, 50)} />
      <Line d={star(5, 74, 43)} width={0.9} opacity={0.6} />
      <Inner />
    </>
  ),
  // A bang, in a ring of printed dots.
  corocoro: (
    <>
      <circle cx="100" cy="100" r="89.6" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="0 11.73" />
      <circle
        cx="100"
        cy="100"
        r="94.8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0 12.409"
        strokeDashoffset="6.205"
      />
      <Line d={star(8, RIM, 64) + star(8, 76, 66, 22.5)} />
      <Inner />
    </>
  ),
  // A whirl, in a ring of blades.
  buddyfight: (
    <>
      <Solid d={around(24, blade)} />
      <Line d={around(12, turning)} width={1.2} opacity={0.8} />
      <Inner />
    </>
  ),
  // A butterfly, in a ring of slashes.
  'persona-series': (
    <>
      <Line d={around(40, slash)} width={2.2} />
      <Line d={wing(1) + wing(-1)} />
    </>
  ),
};
