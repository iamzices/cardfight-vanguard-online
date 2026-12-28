import { MAIN_DECK_SIZE } from '#engine/deck.ts';
import type { Deck } from '../state/decks.ts';
import { WarningIcon } from '../ui/icons.tsx';
import styles from './DeckProgress.module.css';
import { statsOf } from './stats.ts';

/** Why a deck cannot be played as it is: how many cards it has, or a warning if that is not what is wrong. */
export function DeckProgress({ deck }: { deck: Deck }) {
  const { total } = statsOf(deck);
  return (
    <span className={`num ${styles.progress}`}>
      {total === MAIN_DECK_SIZE ? <WarningIcon title="Not legal" /> : `${total}/${MAIN_DECK_SIZE}`}
    </span>
  );
}
