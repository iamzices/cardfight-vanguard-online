import { expect, test } from 'vitest';
import { ANYTHING, findDecks, findLines, type Wanted } from '#app/decks/search.ts';
import { STARTER_DECKS } from '#cards/decks/index.ts';
import { NATIONS, type Nation } from '#engine/types.ts';

const ids = (text: string, nation: Wanted['nation'] = null) =>
  findDecks(STARTER_DECKS, { text, nation }).map((deck) => deck.id);

test('decks are found by name, vanguard, style and nation, however they are typed', () => {
  expect(ids('')).toHaveLength(STARTER_DECKS.length);
  expect(ids('overlo')).toEqual(['overlord']);
  expect(ids('toshiki')).toEqual(['overlord']);
  expect(ids('LEVRE')).toEqual(['levrsoeurs']);
  expect(ids('levre soeurs')).toEqual(['levrsoeurs']);
  expect(ids('flamme glam')).toEqual(['flammeglam']);
  // Any sign may stand for any letter.
  const signed = { ...STARTER_DECKS[0]!, name: 'Br☂ve' };
  expect(findDecks([signed], { ...ANYTHING, text: 'brave' })).toEqual([signed]);
  expect(ids('keter blaster')).toEqual(['blaster-blade', 'phantom-blaster']);
  expect(ids('blaster', 'keter-sanctuary')).toEqual(ids('keter blaster'));
  expect(ids('blaster', 'stoicheia')).toEqual([]);
  expect(ids('nothing like that')).toEqual([]);
  for (const id of ids('swarm stoicheia')) {
    const deck = STARTER_DECKS.find((each) => each.id === id)!;
    expect([deck.style, deck.nation]).toEqual(['Swarm', 'stoicheia']);
  }
});

test('vanguards are found by title, in every nation that can play them', () => {
  const found = (nation: Nation, wanted: Partial<Wanted>) =>
    findLines(nation, { ...ANYTHING, ...wanted }).map(({ id }) => id);
  for (const nation of NATIONS) expect(found(nation, { text: 'griph' })).toEqual(['griphogila']);
  expect(found('stoicheia', { text: 'zorga', nation: 'stoicheia' })).toEqual(['zorga']);
  expect(found('dark-states', { nation: 'stoicheia' })).toEqual([]);
});
