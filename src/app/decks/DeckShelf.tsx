import type { DeckList } from '#engine/deck.ts';
import { BrokenName } from '../cards/BrokenName.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import styles from './DeckShelf.module.css';

/** Which decks something is about: small covers with their names. */
export function DeckShelf({ decks }: { decks: readonly (DeckList & { id: string })[] }) {
  return (
    <ul className={styles.shelf}>
      {decks.map((deck) => (
        <li key={deck.id}>
          <DeckCover deck={deck} />
          <BrokenName name={deck.name} />
        </li>
      ))}
    </ul>
  );
}
