import { BrokenName } from '../cards/BrokenName.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { type Deck, isOwn } from '../state/decks.ts';
import { href } from '../state/router.ts';
import { DeckProgress } from './DeckProgress.tsx';
import tiles from './tiles.module.css';

/** A deck in a list: its cover and its name, and what is the matter with it. Nothing ever is with a ready-made one. */
export function DeckTile({ deck }: { deck: Deck }) {
  return (
    <a className={tiles.tile} href={href({ screen: 'deck', id: deck.id })}>
      <DeckCover deck={deck} className={tiles.picture} travels />
      <BrokenName name={deck.name} />
      {isOwn(deck) && <DeckProgress deck={deck} />}
    </a>
  );
}
