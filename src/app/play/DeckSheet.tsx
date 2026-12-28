import { FittedName } from '../cards/FittedName.tsx';
import { DeckTraits } from '../decks/DeckTraits.tsx';
import { FinishLink } from '../decks/FinishLink.tsx';
import { FriendLink } from '../decks/FriendLink.tsx';
import { type Deck, isOwn, isPlayable } from '../state/decks.ts';
import { ButtonLink } from '../ui/Button.tsx';
import { PencilIcon } from '../ui/icons.tsx';
import styles from './DeckSheet.module.css';

/** What the chosen deck is like, and the ways to play it. */
export function DeckSheet({ deck }: { deck: Deck }) {
  return (
    <section className={styles.sheet} id="deck-sheet" role="tabpanel" aria-label={deck.name}>
      <div key={deck.id} className={styles.about}>
        <h2>
          <FittedName of={deck} size="l" />
        </h2>
        {!isOwn(deck) && (
          <>
            <p className={styles.pitch}>{deck.pitch}</p>
            <DeckTraits deck={deck} />
          </>
        )}
      </div>
      <div className={styles.ways}>
        {isPlayable(deck) ? (
          <>
            <ButtonLink
              look="primary"
              size="l"
              className={styles.play}
              to={{ screen: 'versus', id: deck.id }}
            >
              Play VS Computer
            </ButtonLink>
            <FriendLink deck={deck} />
          </>
        ) : (
          <FinishLink deck={deck} size="l" className={styles.play} icon={<PencilIcon />} />
        )}
        <ButtonLink to={{ screen: 'deck', id: deck.id }}>Deck list</ButtonLink>
      </div>
    </section>
  );
}
