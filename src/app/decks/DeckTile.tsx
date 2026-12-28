import { BrokenName } from '../cards/BrokenName.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { type Deck, isOwn, isPlayable } from '../state/decks.ts';
import { href } from '../state/router.ts';
import { DeckProgress } from './DeckProgress.tsx';
import tiles from './tiles.module.css';

/** A deck in a list: its cover and its name. Those that cannot be played as they are show why. */
export function DeckTile({ deck }: { deck: Deck }) {
  return (
    <a className={tiles.tile} href={href({ screen: 'deck', id: deck.id })}>
      <DeckCover deck={deck} className={tiles.picture} travels />
      <BrokenName name={deck.name} />
      {isOwn(deck) && !isPlayable(deck) && <DeckProgress deck={deck} />}
    </a>
  );
}
