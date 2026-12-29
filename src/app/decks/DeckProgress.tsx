import { MAIN_DECK_SIZE } from '#engine/deck.ts';
import { type Deck, flawOf } from '../state/decks.ts';
import { WarningIcon } from '../ui/icons.tsx';
import styles from './DeckProgress.module.css';
import { statsOf } from './stats.ts';

/** What is the matter with a deck: how many cards it has as long as some are missing, and otherwise a warning. */
export function DeckProgress({ deck }: { deck: Deck }) {
  const flaw = flawOf(deck);
  if (!flaw) return null;
  const { total } = statsOf(deck);
  return (
    <span className={`num ${styles.progress}`}>
      {total === MAIN_DECK_SIZE ? <WarningIcon title={flaw} /> : `${total}/${MAIN_DECK_SIZE}`}
    </span>
  );
}
