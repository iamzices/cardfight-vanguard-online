/** Players for a room: a name, a deck, and what the other one sees of it. */
import { RESTRICTIONS } from '#cards/restrictions.ts';
import type { DeckList } from '#engine';
import { seedRng } from '#engine/rng.ts';
import type { Contestant } from '#match/protocol.ts';
import { randomDeck } from './randomDeck.ts';

export const someDeck = (seed: string): DeckList =>
  randomDeck('dragon-empire', seedRng(seed), 'overlord', RESTRICTIONS);
export const contestant = (name: string, deck: DeckList = someDeck(name)): Contestant => ({
  info: { name, nation: deck.nation, deckName: deck.name, cover: deck.ride[3]! },
  deck,
});
