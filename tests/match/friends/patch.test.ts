import { describe, expect, test } from 'vitest';
import { nextInt, type RngState, seedRng } from '#engine/rng.ts';
import { diff, patch } from '#match/friends/patch.ts';

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('differences', () => {
  test.each<[string, unknown, unknown, unknown]>([
    ['nothing', { a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }, undefined],
    ['a new value', { a: 1, b: 2 }, { a: 1, b: 3 }, { b: [3] }],
    ['a new property', {}, { a: 0 }, { a: [0] }],
    ['a property that is gone', { a: 1, b: 2 }, { a: 1 }, { b: 0 }],
    ['one that turned undefined, which JSON leaves out', { a: 1 }, { a: undefined }, { a: 0 }],
    ['something to nothing', { a: { b: 1 } }, { a: null }, { a: [null] }],
    ['nothing to something', { a: null }, { a: { b: 1 } }, { a: [{ b: 1 }] }],
    ['a list to a thing', { a: [1] }, { a: { 0: 1 } }, { a: [{ 0: 1 }] }],
    ['a list that grows', { a: [1, 2] }, { a: [1, 2, 3] }, { a: [2, 0, [3]] }],
    ['a list that shrinks in the middle', { a: [1, 2, 3, 4] }, { a: [1, 4] }, { a: [1, 2, []] }],
    ['a list with repeats', { a: [7, 7] }, { a: [7, 7, 7] }, { a: [2, 0, [7]] }],
    ['a list with nothing in common', { a: [1, 2] }, { a: [3] }, { a: [[3]] }],
    ['a list that empties', { a: [1] }, { a: [] }, { a: [[]] }],
    ['inside a list of things', [{ a: 1 }, { a: 2 }], [{ a: 1 }, { a: 3 }], { 1: { a: [3] } }],
  ])('%s', (_, before, after, expected) => {
    const change = diff(before, after);
    expect(change).toEqual(expected);
    if (change !== undefined) expect(patch(before, copy(change))).toEqual(copy(after));
  });

  test('any value can be turned into any other', () => {
    const rng = seedRng('anything');
    for (let i = 0; i < 3000; i++) {
      const before = anything(rng, 3);
      const after = nextInt(rng, 3) ? altered(before, rng) : anything(rng, 3);
      const untouched = JSON.stringify(before);
      const change = diff(before, after);
      if (change === undefined) expect(after).toEqual(before);
      else expect(patch(before, copy(change))).toEqual(after);
      expect(JSON.stringify(before)).toBe(untouched);
    }
  });

  test('whatever did not change stays the very same object', () => {
    const before = { cards: { 1: { power: 5 }, 2: { power: 6 } }, sides: [{ hand: [1] }, { hand: [2] }] };
    const after = patch(before, { cards: { 2: { power: [7] } } }) as typeof before;
    expect(after.cards[1]).toBe(before.cards[1]);
    expect(after.sides).toBe(before.sides);
    expect(after.cards[2]).toEqual({ power: 7 });
  });
});

function anything(rng: RngState, depth: number): unknown {
  const kind = nextInt(rng, depth > 0 ? 7 : 5);
  if (kind === 0) return null;
  if (kind === 1) return nextInt(rng, 2) === 1;
  if (kind < 4) return nextInt(rng, 4);
  if (kind === 4) return 'abc'.slice(nextInt(rng, 3));
  const size = nextInt(rng, 5);
  if (kind === 5) return Array.from({ length: size }, () => anything(rng, depth - 1));
  return Object.fromEntries(
    Array.from({ length: size }, () => ['abcdef'[nextInt(rng, 6)], anything(rng, depth - 1)]),
  );
}
/** The same value with something changed somewhere inside, as from one view to the next. */
function altered(value: unknown, rng: RngState): unknown {
  if (Array.isArray(value)) {
    const list = value.slice();
    const at = nextInt(rng, list.length + 1);
    if (nextInt(rng, 2) && at < list.length) list[at] = altered(list[at], rng);
    else list.splice(at, nextInt(rng, 3), ...(nextInt(rng, 2) ? [anything(rng, 1)] : []));
    return list;
  }
  if (typeof value !== 'object' || value === null) return anything(rng, 1);
  const thing: Record<string, unknown> = { ...value };
  const key = 'abcdef'[nextInt(rng, 6)]!;
  if (nextInt(rng, 4) === 0) delete thing[key];
  else thing[key] = key in thing ? altered(thing[key], rng) : anything(rng, 1);
  return thing;
}
