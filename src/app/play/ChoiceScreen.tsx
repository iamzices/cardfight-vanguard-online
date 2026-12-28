import type { Nation } from '#engine/types.ts';
import { NationShelf } from './NationShelf.tsx';
import { Nations } from './Nations.tsx';

/** Choosing a deck: first a place, then one of the decks that live there. */
export function ChoiceScreen({ nation }: { nation?: Nation }) {
  return nation ? <NationShelf nation={nation} /> : <Nations />;
}
