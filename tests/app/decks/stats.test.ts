import { expect, test } from 'vitest';
import { statsOf } from '#app/decks/stats.ts';
import { cardNamed } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';

test('every card of a deck is in the list, however high its grade', () => {
  for (const deck of STARTER_DECKS) {
    const listed = statsOf(deck).groups.flatMap(({ entries }) => entries.map(({ card, n }) => [card.id, n]));
    expect(Object.fromEntries(listed), deck.name).toEqual({ ...deck.main, ...deck.stride });
  }
});

test('counts a trigger order among the triggers alone', () => {
  const [deck] = STARTER_DECKS;
  const { triggers, orders, groups } = statsOf({ ...deck!, main: { [cardNamed('Buddy Help')!.id]: 4 } });
  expect([triggers, orders, groups.map(({ title }) => title)]).toEqual([4, 0, ['Triggers']]);
});

test('counts the units by grade, up to the highest', () => {
  const [deck] = STARTER_DECKS;
  const tree = cardNamed('Dragontree of Advent, Sephirogila')!;
  expect(statsOf({ ...deck!, main: {} }).byGrade).toEqual([0]);
  expect(statsOf({ ...deck!, main: { [tree.id]: 4 } }).byGrade).toEqual([...Array(10).fill(0), 4]);
});
