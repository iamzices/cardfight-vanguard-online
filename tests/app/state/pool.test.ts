import { expect, test } from 'vitest';
import { problemsOf, vanguardOf } from '#app/state/decks.ts';
import { findCard, LINES, lineTitle, POOL } from '#app/state/pool.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { RIDE_DECKS } from '#cards/lines.ts';
import { belongsTo } from '#engine/deck.ts';
import { NATIONS } from '#engine/types.ts';

test('every ride line in the cards has a title and a nation', () => {
  const known = new Set(LINES.map((line) => line.id));
  expect(new Set(POOL.flatMap((card) => card.lines))).toEqual(known);
  expect(new Set(LINES.map((line) => line.title)).size).toBe(known.size);
  for (const { id, nation, cards } of LINES)
    if (nation)
      expect(
        cards.filter((card) => !belongsTo(card, nation)),
        id,
      ).toEqual([]);
  expect(lineTitle('daiyusha')).toBe('Dimensional Robo');
});

test('every ride line has a ride deck: that of its only ready-made deck, or else one of its own', () => {
  const known = [...STARTER_DECKS.map((deck) => deck.line), ...Object.keys(RIDE_DECKS)];
  expect(known.toSorted()).toEqual(LINES.map((line) => line.id).toSorted());
  for (const { id, nation, ride, partner } of LINES) {
    expect(vanguardOf({ ride, partner })?.lines, id).toContain(id);
    expect(
      ride.map((each) => findCard(each)!).filter(({ kind }) => kind !== 'crest'),
      id,
    ).toHaveLength(4);
    for (const place of nation ? [nation] : NATIONS)
      expect(
        problemsOf({ name: id, nation: place, ride, partner, main: {} }).filter(
          ({ kind }) => kind === 'rule',
        ),
        `${id} in ${place}`,
      ).toEqual([]);
  }
});
