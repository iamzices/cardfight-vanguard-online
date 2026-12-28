import { expect, test } from 'vitest';
import { rivalsOf } from '#app/state/rivals.ts';
import { STARTER_DECKS, starterDeck } from '#cards/decks/index.ts';

test('the computer picks a deck that makes for an even match', () => {
  for (const deck of STARTER_DECKS) {
    const rivals = rivalsOf(deck, 'normal');
    expect(rivals).toHaveLength(8);
    expect(rivals).not.toContain(deck);
    const gaps = rivals.map((d) => Math.abs(d.strength - deck.strength));
    // Only the strongest and the weakest have to put up with more.
    if (deck.strength > 30 && deck.strength < 65) expect(Math.max(...gaps), deck.id).toBeLessThanOrEqual(12);
  }
});

test('on the easy level it is one that is simple to play against', () => {
  for (const deck of STARTER_DECKS)
    for (const rival of rivalsOf(deck, 'easy')) expect(rival.difficulty).toBe(1);
});

test('a deck of one’s own is matched like the ready-made one with its vanguard', () => {
  const overlord = starterDeck('overlord')!;
  const { ride, main, nation } = overlord;
  const own = { id: 'own-1', name: 'Mine', nation, ride, main };
  // The ready-made one is the best match of all; the others are the same as for that.
  const [best, ...others] = rivalsOf(own, 'normal');
  expect(Math.abs(best!.strength - overlord.strength)).toBe(0);
  for (const rival of others) if (rival !== overlord) expect(rivalsOf(overlord, 'normal')).toContain(rival);
});
