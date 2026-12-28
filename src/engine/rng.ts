/**
 * A seedable generator whose other numbers cannot be worked out from those somebody has seen: ChaCha with 8 rounds.
 * Players see how their own deck was shuffled, and must learn nothing about their opponent's from it. The state is
 * a key of three integers and how many numbers have been drawn, so it serialises with the match.
 */
export type RngState = [key: number, key: number, key: number, drawn: number];

/** Spreads any string over the key (cyrb128). */
export function seedRng(seed: string): RngState {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  return [h1 >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, 0];
}

/** "expand 16-byte k", as in every ChaCha with a key of that length. */
const CONSTANTS = [0x61707865, 0x3120646e, 0x79622d36, 0x6b206574];
/** Which words of a block are mixed with each other: its columns, then its diagonals. */
const QUARTERS = [
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  [0, 5, 10, 15],
  [1, 6, 11, 12],
  [2, 7, 8, 13],
  [3, 4, 9, 14],
] as const;

/** Sixteen numbers at once. */
function block(a: number, b: number, c: number, index: number): Uint32Array {
  const start = Uint32Array.of(...CONSTANTS, a, b, c, 0, a, b, c, 0, index, 0, 0, 0);
  const x = start.slice();
  const add = (to: number, from: number): void => {
    x[to] = x[to]! + x[from]!;
  };
  const turn = (to: number, by: number, bits: number): void => {
    const word = x[to]! ^ x[by]!;
    x[to] = (word << bits) | (word >>> (32 - bits));
  };
  for (let round = 0; round < 8; round += 2)
    for (const [p, q, r, s] of QUARTERS) {
      add(p, q);
      turn(s, p, 16);
      add(r, s);
      turn(q, r, 12);
      add(p, q);
      turn(s, p, 8);
      add(r, s);
      turn(q, r, 7);
    }
  return x.map((word, i) => word + start[i]!);
}

/** The block made last, and what it was made from. Numbers are nearly always drawn one after the other. */
let latest: { from: readonly number[]; words: Uint32Array } = { from: [], words: new Uint32Array(16) };

/** Uniform in [0, 1). Advances `state` in place. */
export function nextFloat(state: RngState): number {
  const [a, b, c, drawn] = state;
  const index = Math.floor(drawn / 16);
  const { from } = latest;
  if (from[0] !== a || from[1] !== b || from[2] !== c || from[3] !== index)
    latest = { from: [a, b, c, index], words: block(a, b, c, index) };
  state[3] = drawn + 1;
  return latest.words[drawn % 16]! / 2 ** 32;
}

export const nextInt = (state: RngState, bound: number): number => Math.floor(nextFloat(state) * bound);

export function shuffle<T>(state: RngState, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = nextInt(state, i + 1);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
