import type { DeckList } from '#engine/deck.ts';
import { coverOf } from '../state/decks.ts';
import { findCard } from '../state/pool.ts';
import { classes } from '../ui/classes.ts';
import { CardBack, CardFace } from './CardFace.tsx';
import styles from './DeckCover.module.css';
import { Travels } from './Travels.tsx';

interface DeckCoverProps {
  deck: DeckList & { id: string };
  className?: string;
  /** Moves on to where the next page shows this deck. Only for one cover of it on every page. */
  travels?: boolean;
}

/**
 * A deck's cover card, or a card's back while it has no cards. Fills the width it is given. The name of the deck always
 * stands beside it, so a screen reader passes it over.
 */
export function DeckCover({ deck, className, travels = false }: DeckCoverProps) {
  const card = findCard(coverOf(deck) ?? '');
  const cover = (
    <span className={classes(styles.cover, className)} data-nation={deck.nation} aria-hidden="true">
      {card ? <CardFace card={card} variant="art" /> : <CardBack />}
    </span>
  );
  return travels ? <Travels deck={deck.id}>{cover}</Travels> : cover;
}
